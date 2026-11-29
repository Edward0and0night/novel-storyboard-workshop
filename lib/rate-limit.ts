/**
 * 极简的滑动窗口限流：按 IP 统计一段时间内的请求数。
 *
 * 局限性（比赛 demo 可接受，正式产品需换成 Redis / Upstash）：
 * - 状态存在进程内存里，多实例或无服务器环境各算各的；
 * - 进程重启即清零。
 *
 * 目的是挡住"写个 for 循环刷爆 API 额度"这类最简单的滥用，不是精密配额系统。
 */

const WINDOW_MS = 10 * 60 * 1000; // 10 分钟
const MAX_REQUESTS = 6; // 每 IP 每 10 分钟 6 次（一次生成约 8–20 秒）
const MAX_TRACKED_IPS = 5_000; // 防止内存被随机 IP 撑爆

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

function prune(now: number) {
  if (buckets.size <= MAX_TRACKED_IPS) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
  // 还是很满说明正被刷，直接清空旧的（宁可少限流，也不吃满内存）
  if (buckets.size > MAX_TRACKED_IPS) buckets.clear();
}

export type RateLimitResult =
  | { ok: true; remaining: number }
  | { ok: false; retryAfterSeconds: number };

export function rateLimit(key: string, now: number = Date.now()): RateLimitResult {
  prune(now);
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { ok: true, remaining: MAX_REQUESTS - 1 };
  }

  if (bucket.count >= MAX_REQUESTS) {
    return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }

  bucket.count += 1;
  return { ok: true, remaining: MAX_REQUESTS - bucket.count };
}

export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}