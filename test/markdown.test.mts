import assert from "node:assert/strict";
import { test } from "node:test";
import { shotsToMarkdown } from "../lib/markdown.ts";

const shots = [
  {
    n: 1,
    scene: "巷口 | 雨夜",
    camera: "手持跟拍",
    dialogue: "第一句\n第二句",
    narration: "",
    visualPrompt: "rain, neon",
    mood: "紧张",
    seconds: 8,
  },
];

test("表头、镜头数与总时长写进 Markdown", () => {
  const md = shotsToMarkdown(shots, "第 1 章");
  assert.match(md, /^# 第 1 章/);
  assert.match(md, /1 个镜头/);
  assert.match(md, /8 秒/);
});

test("单元格里的竖线和换行不会撑破表格", () => {
  const md = shotsToMarkdown(shots);
  const row = md.split("\n").find((line) => line.startsWith("| 1 |"));
  assert.ok(row);
  assert.match(row, /巷口 \\\| 雨夜/);
  assert.match(row, /第一句<br>第二句/);
});