# Novel Storyboard Workshop

Paste a novel chapter. Get a shootable storyboard for a vertical short drama.

One chapter (500–5,000 characters) becomes 8–12 shot cards — scene, camera, dialogue, mood, duration — ready to copy as image prompts or export as a Markdown shooting board. Built for novelists who want to turn their own chapters into short drama, without spending an evening storyboarding by hand.

## Try it

Live demo: <!-- 12 月 2 日部署后填入 Vercel 地址 -->

1. Paste a chapter, or click **试试示例章节 (Try the sample chapter)** — Chapter 1 of my own novel, about a delivery rider named Qi Yue.

2. Click Generate. The model returns 8–12 structured shots (about 25–45 seconds).

3. Expand a card to copy its full visual prompt, or export the whole board as Markdown.

Works on mobile too: no horizontal scroll at 375px, and the Generate button stays pinned to the bottom of the screen.

## Built with Kiro

- **Spec-first:** requirements, design and tasks were written in `.kiro/specs/novel-storyboard/` before any code, and Kiro implemented them task by task.

- **Steering in the loop:** the backend was switched from Gemini to tokenfuture (`cn:deepseek-v4.1-flash`) when the first endpoint returned 400; dialogue is capped at 2 lines per shot; all empty and error states are in Chinese.

- **Kiro self-QA:** Kiro drove real Chrome at a 375px viewport with touch emulation, ran 15 acceptance checks, found a real sticky-button bug (`overflow-x: hidden` on `html, body` broke `position: sticky`), fixed it with `overflow-x: clip`, and re-ran to 15/15 before committing and pushing.

## Run locally

```bash
npm install
npm run dev
```

Create a `.env.local` file with your key (never commit it):

```
GEMINI_API_KEY=your-tokenfuture-key-here
```

Note: despite the variable name, the app currently calls the tokenfuture endpoint `https://tokenfuture.si/v1`, model (`cn:deepseek-v4.1-flash`); the value must be the tokenfuture key, not a Gemini key.

## Costume Contest — Kiroween 2026

A gothic workshop for ghost stories: paste a chapter, leave with a shooting board.
