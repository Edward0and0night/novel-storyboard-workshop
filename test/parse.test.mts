import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_SHOTS, MAX_SECONDS, MIN_SECONDS, parseShots } from "../lib/parse.ts";

type Raw = Record<string, unknown>;

function raw(over: Raw = {}): Raw {
  return {
    scene: "城中村窄巷 · 夜",
    camera: "低角度手持跟拍",
    dialogue: "你叫什么名字？",
    narration: "",
    visualPrompt: "rain-soaked alley, low angle handheld",
    mood: "紧张",
    seconds: 8,
    ...over,
  };
}

test("解析裸数组，并补上连续的镜头号", () => {
  const shots = parseShots(JSON.stringify([raw(), raw()]));
  assert.ok(shots);
  assert.equal(shots.length, 2);
  assert.deepEqual(
    shots.map((s) => s.n),
    [1, 2],
  );
  assert.equal(shots[0].scene, "城中村窄巷 · 夜");
});

test("解析 { shots: [...] } 包装", () => {
  const shots = parseShots(JSON.stringify({ shots: [raw()] }));
  assert.equal(shots?.length, 1);
});

test("去掉 ```json 代码围栏", () => {
  const text = "```json\n" + JSON.stringify([raw()]) + "\n```";
  assert.equal(parseShots(text)?.length, 1);
});

test("非 JSON 或结构不合格返回 null（触发一次重试）", () => {
  assert.equal(parseShots("抱歉，我无法完成这个请求。"), null);
  assert.equal(parseShots("[]"), null);
  assert.equal(parseShots(JSON.stringify([raw({ scene: "" })])), null);
  assert.equal(parseShots(JSON.stringify([raw({ visualPrompt: undefined })])), null);
});

test("时长被夹在 5–15 秒之间，非法值取默认值", () => {
  const shots = parseShots(
    JSON.stringify([raw({ seconds: 1 }), raw({ seconds: 99 }), raw({ seconds: "abc" })]),
  );
  assert.ok(shots);
  assert.equal(shots[0].seconds, MIN_SECONDS);
  assert.equal(shots[1].seconds, MAX_SECONDS);
  assert.equal(shots[2].seconds, 8);
});

test("对白是数组时拼成多行，而不是逗号串", () => {
  const shots = parseShots(JSON.stringify([raw({ dialogue: ["第一句。", "第二句。"] })]));
  assert.equal(shots?.[0].dialogue, "第一句。\n第二句。");
});

test("镜头过多时截断，避免前端渲染上百张卡片", () => {
  const many = Array.from({ length: MAX_SHOTS + 5 }, () => raw());
  assert.equal(parseShots(JSON.stringify(many))?.length, MAX_SHOTS);
});