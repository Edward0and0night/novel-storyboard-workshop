import type { Shot } from "./types";

export const HISTORY_KEY = "storyboard-history";
const LIMIT = 5;

/** 最近一次生成：`chapter` 存全文，点一下就能回填重新看分镜。 */
export type HistoryEntry = { at: number; preview: string; chapter: string; shots: Shot[] };

/** 服务端渲染时的快照：历史只存在浏览器里，SSR 一律当空。 */
const EMPTY: HistoryEntry[] = Object.freeze([]) as unknown as HistoryEntry[];

const listeners = new Set<() => void>();
let cache: HistoryEntry[] | null = null;

function isEntry(value: unknown): value is HistoryEntry {
  if (!value || typeof value !== "object") return false;
  const e = value as Record<string, unknown>;
  return (
    typeof e.at === "number" &&
    typeof e.preview === "string" &&
    typeof e.chapter === "string" &&
    Array.isArray(e.shots)
  );
}

/** 读 localStorage；数据可能是旧版本或被手改过，逐条校验。 */
function read(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const list: unknown = JSON.parse(raw);
    return Array.isArray(list) ? list.filter(isEntry).slice(0, LIMIT) : [];
  } catch {
    return [];
  }
}

export function loadHistory(): HistoryEntry[] {
  cache = read();
  return cache;
}

export function getHistorySnapshot(): HistoryEntry[] {
  if (!cache) cache = read();
  return cache;
}

export function getHistoryServerSnapshot(): HistoryEntry[] {
  return EMPTY;
}

/** 配合 useSyncExternalStore：写入后通知界面刷新。 */
export function subscribeHistory(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function commit(list: HistoryEntry[]) {
  cache = list;
  for (const listener of listeners) listener();
}

export function saveHistory(chapter: string, shots: Shot[]): void {
  const entry: HistoryEntry = {
    at: Date.now(),
    preview: chapter.trim().slice(0, 40),
    chapter: chapter.trim(),
    shots,
  };
  const list = [entry, ...getHistorySnapshot()].slice(0, LIMIT);
  commit(list);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
  } catch {
    // localStorage 不可用或已满时忽略，界面上的记录仍然保留
  }
}

export function clearHistory(): void {
  commit([]);
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // 同上
  }
}