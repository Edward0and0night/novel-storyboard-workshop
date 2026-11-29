import { NextResponse } from "next/server";
import { MAX_CHARS, MIN_CHARS } from "@/lib/types";
import { RETRY_INSTRUCTION, SYSTEM_PROMPT, buildUserPrompt } from "@/lib/prompt";
import { parseShots } from "@/lib/parse";
import { clientIp, rateLimit } from "@/lib/rate-limit";

/** 平台（如 Vercel）上的单次函数时长上限，和下面的总预算一起卡住最坏情况。 */
export const maxDuration = 60;

const BASE_URL = (process.env.LLM_BASE_URL || "https://tokenfuture.si/v1").replace(/\/+$/, "");
const DEFAULT_MODEL = "cn:deepseek-v4.1-flash";
/** 一次请求的总时间预算：两次模型调用共用一个截止时间，避免叠加超时。 */
const TOTAL_BUDGET_MS = 52_000;
/** 第一次调用至少给这么多时间，剩下的留给重试。 */
const FIRST_ATTEMPT_MS = 26_000;
const MIN_ATTEMPT_MS = 12_000;
/** 请求体上限：5000 字中文 + JSON 包装远小于这个数，超了直接拒，不解析。 */
const MAX_BODY_BYTES = 64 * 1024;

type Msg = { role: "system" | "user" | "assistant"; content: string };

type LLMResponse = {
  choices?: { message?: { content?: unknown } }[];
};

function fail(message: string, status: number, headers?: Record<string, string>) {
  return NextResponse.json({ error: message }, { status, headers });
}

function apiKey(): string | undefined {
  // 变量名历史上叫 GEMINI_API_KEY（其实是 tokenfuture 的 key），两个都认，方便平滑改名
  return process.env.LLM_API_KEY || process.env.GEMINI_API_KEY;
}

/** 上游网关的错误：区分「我们的问题」和「网关额度/繁忙」，才能给出有用的提示。 */
class UpstreamError extends Error {
  constructor(
    readonly upstreamStatus: number,
    message: string,
  ) {
    super(message);
  }
}

async function callLLM(key: string, messages: Msg[], timeoutMs: number): Promise<string> {
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.LLM_MODEL || DEFAULT_MODEL,
      messages,
      response_format: { type: "json_object" },
      temperature: 0.7,
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    // 只记状态码和长度：detail 里可能有用户的小说原文
    console.error(`[storyboard] upstream ${res.status}, body ${detail.length} chars`);
    throw new UpstreamError(res.status, `upstream ${res.status}`);
  }
  const data = (await res.json()) as LLMResponse;
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new Error("empty response");
  return content;
}

/** 把内部异常翻译成用户能看懂的中文 + 合适的 HTTP 状态。 */
function describeFailure(e: unknown): { message: string; status: number } {
  if (e instanceof UpstreamError) {
    if (e.upstreamStatus === 401 || e.upstreamStatus === 403) {
      return { message: "模型密钥无效或没有权限，请检查服务器环境变量。", status: 500 };
    }
    if (e.upstreamStatus === 429) {
      return { message: "模型服务繁忙或额度用完了，请过几分钟再试。", status: 503 };
    }
    return { message: "模型服务暂时不可用，请稍后再试。", status: 502 };
  }
  if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) {
    return { message: "模型响应超时了，请重试一次或换一段更短的章节。", status: 504 };
  }
  return { message: "生成失败，请检查网络或稍后再试。", status: 502 };
}

export async function POST(req: Request) {
  const key = apiKey();
  if (!key) {
    return fail("服务器未配置 GEMINI_API_KEY（或 LLM_API_KEY），请在环境变量里设置。", 500);
  }

  // 1) 请求体大小：读之前就先看声明的长度
  const declaredLength = Number(req.headers.get("content-length") ?? 0);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return fail("请求内容过大。", 413);
  }

  // 2) 限流：按 IP，挡住循环刷接口烧额度
  const limit = rateLimit(clientIp(req));
  if (!limit.ok) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSeconds / 60));
    return fail(`请求太频繁了，请约 ${minutes} 分钟后再试。`, 429, {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  }

  // 3) 解析入参
  let chapter = "";
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY_BYTES) return fail("请求内容过大。", 413);
    const body = JSON.parse(raw) as { chapter?: unknown };
    chapter = typeof body?.chapter === "string" ? body.chapter.trim() : "";
  } catch {
    return fail("请求格式不正确。", 400);
  }
  if (chapter.length < MIN_CHARS) return fail(`章节至少需要 ${MIN_CHARS} 个字。`, 400);
  if (chapter.length > MAX_CHARS) return fail(`章节最多 ${MAX_CHARS} 个字。`, 400);

  // 4) 调模型：该网关实测会忽略 system 角色，因此把指令并入 user 消息
  const messages: Msg[] = [
    { role: "user", content: `${SYSTEM_PROMPT}\n\n${buildUserPrompt(chapter)}\n\n现在只输出 JSON 对象。` },
  ];

  const deadline = Date.now() + TOTAL_BUDGET_MS;
  const remaining = () => deadline - Date.now();

  try {
    let text = await callLLM(key, messages, Math.min(FIRST_ATTEMPT_MS, remaining()));
    let shots = parseShots(text);

    if (!shots && remaining() > MIN_ATTEMPT_MS) {
      // 仅重试一次：要求只返回 JSON，且只用剩余预算
      text = await callLLM(
        key,
        [...messages, { role: "assistant", content: text }, { role: "user", content: RETRY_INSTRUCTION }],
        Math.min(FIRST_ATTEMPT_MS, remaining()),
      );
      shots = parseShots(text);
    }

    if (!shots) {
      console.error(`[storyboard] unparseable after retry, output ${text.length} chars`);
      return fail("模型返回的内容无法解析，请稍后再试。", 502);
    }
    return NextResponse.json({ shots });
  } catch (e) {
    console.error("[storyboard] call failed:", e instanceof Error ? e.message : e);
    const { message, status } = describeFailure(e);
    return fail(message, status);
  }
}