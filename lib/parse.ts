import type { Shot } from "./types";

/** 单个镜头的时长范围（秒），前后端共用。 */
export const MIN_SECONDS = 5;
export const MAX_SECONDS = 15;
/** 防御：模型偶尔会返回几十个镜头，超过这个数就截断，避免前端一次渲染上百张卡片。 */
export const MAX_SHOTS = 20;
const DEFAULT_SECONDS = 8;

function asText(value: unknown, sep = "\n"): string {
  if (typeof value === "string") return value;
  // 有些模型会把对白返回成数组，拼起来比 String([...]) 的逗号更可读
  if (Array.isArray(value)) return value.filter((v) => typeof v === "string").join(sep);
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function clampSeconds(value: unknown): number {
  const sec = Math.round(Number(value));
  if (!Number.isFinite(sec)) return DEFAULT_SECONDS;
  return Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, sec));
}

/**
 * 从模型输出里解析分镜表。
 * 返回 null 表示格式不合格（调用方据此决定是否重试一次）。
 */
export function parseShots(text: string): Shot[] | null {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  let obj: unknown;
  try {
    obj = JSON.parse(cleaned);
  } catch {
    return null;
  }

  const arr = Array.isArray(obj)
    ? obj
    : (obj as { shots?: unknown } | null)?.shots;
  if (!Array.isArray(arr) || arr.length === 0) return null;

  // 字段缺失（如没有 scene / visualPrompt）视为格式不合格，触发重试
  const ok = arr.every(
    (s) =>
      s &&
      typeof s.scene === "string" &&
      s.scene.trim() !== "" &&
      typeof s.visualPrompt === "string" &&
      s.visualPrompt.trim() !== "",
  );
  if (!ok) return null;

  return arr.slice(0, MAX_SHOTS).map((s, i): Shot => {
    const shot = s as Record<string, unknown>;
    return {
      n: i + 1,
      scene: asText(shot.scene).trim(),
      camera: asText(shot.camera).trim(),
      dialogue: asText(shot.dialogue).trim(),
      narration: asText(shot.narration).trim(),
      visualPrompt: asText(shot.visualPrompt, ", ").trim(),
      mood: asText(shot.mood).trim(),
      seconds: clampSeconds(shot.seconds),
    };
  });
}