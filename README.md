# Novel Storyboard Workshop

Paste a novel chapter. Get a shootable storyboard for a vertical short drama.

One chapter (500–5,000 characters) becomes 8–12 shot cards — scene, camera, dialogue, mood, duration — ready to copy as image prompts or export as a Markdown shooting board. Built for novelists who want to turn their own chapters into short drama, without spending an evening storyboarding by hand.

## Try it

Live demo: <!-- 12 月 2 日部署后填入 Vercel 地址 -->

1. Paste a chapter, or click **试试示例章节 (Try the sample chapter)** — Chapter 1 of my own novel, about a delivery rider named Qi Yue.

2. Click Generate. The model returns 8–12 structured shots covering about **60–120 seconds** of screen time; the round trip usually takes 10–20 seconds.

3. Expand a card to copy its full visual prompt, or export the whole board as Markdown.

Works on mobile too: no horizontal scroll at 375px, and the Generate button stays pinned to the bottom of the screen.

## What it does

- **Structured output, not prose.** The prompt and the server-side parser agree on one JSON shape; a malformed answer is retried once, then reported in Chinese instead of crashing the page.
- **Dialogue stays verbatim.** The model may only condense, never invent lines, so the board can be shot against the original text.
- **Recent generations** are kept in `localStorage` (last 5) and can be restored with one click — no login, no database.
- **Export**: Markdown table, or clipboard copy.

## Built with Kiro

- **Spec-first:** requirements, design and tasks were written in `.kiro/specs/novel-storyboard/` before any code, and Kiro implemented them task by task.

- **Steering in the loop:** the backend was switched from Gemini to tokenfuture (`cn:deepseek-v4.1-flash`) when the first endpoint returned 400; dialogue is capped at 2 lines per shot; all empty and error states are in Chinese.

- **Kiro self-QA:** Kiro drove real Chrome at a 375px viewport with touch emulation, ran 15 acceptance checks, found a real sticky-button bug (`overflow-x: hidden` on `html, body` broke `position: sticky`), fixed it with `overflow-x: clip`, and re-ran to 15/15 before committing and pushing.

- **Self-review pass:** after the feature work I reviewed the whole repo and hardened the parts a demo usually skips — per-IP rate limiting, a shared time budget for the two model calls (so retries can't stack past the platform limit), request-size caps, accessibility fixes on the shot cards (no nested interactive elements, `aria-expanded`, live-region feedback, WCAG AA contrast), a real restore path for the history feature, unit tests on the parser and Markdown export, and a GitHub Actions CI workflow.

## Run locally

```bash
npm install
npm run dev
```

Create a `.env.local` file with your key (never commit it) — see `.env.example`:

```
LLM_API_KEY=your-tokenfuture-key
LLM_MODEL=cn:deepseek-v4.1-flash
LLM_BASE_URL=https://tokenfuture.si/v1
```

`LLM_MODEL` and `LLM_BASE_URL` are optional and default to the values above. The older `GEMINI_API_KEY` name is still read as a fallback, because despite the name the value has always been the tokenfuture key, not a Gemini key.

Other scripts:

```bash
npm run lint       # eslint
npm run typecheck  # tsc --noEmit
npm test           # node --test (parser + markdown export, no extra dependencies)
npm run build
```

## Notes on the stack

Next.js 16.4 (App Router, Turbopack) + React 19 + Tailwind 4. Tailwind is wired through the `@tailwindcss/turbopack` loader in `next.config.ts` instead of PostCSS — one less config file, and the build output was verified to contain the theme tokens. Fonts: Cinzel is self-hosted through `next/font` (no runtime third-party request), Chinese falls back to the system serif stack.

The API route keeps the model key server-side only; the browser never sees it.

## Costume Contest — Kiroween 2026

A gothic workshop for ghost stories: paste a chapter, leave with a shooting board.