# Noor Pulse (Ramadan Sync)

An AI-assisted Ramadan energy, nutrition and health companion for Pakistani users. It builds a 30-day Sehri/Iftar plan from your profile, adapts it from a 20-second evening check-in, and explains every change.

**Live:** https://noor-pulse.vercel.app

> Noor Pulse gives general wellness guidance and app estimates. It is not medical advice.

## 2-minute demo script

1. **Landing page** – scroll the cards and the "How Noor Pulse uses AI" panel.
2. **Sign up → "Try with demo data"** – a Day 10 account with check-ins, meals, pantry and chats.
3. **Today** – Sehri/Iftar options, the live sky clock (device clock vs. the city's sunrise/sunset), and prayer/water times.
4. **Past days** – click a previous day on the ribbon: read-only, so history can't be edited.
5. **Ask Noor** – type `swap chana chaat for khichdi at iftar`. Rules answer first, then you see a grocery cost preview and the swapped dish is rotated to a later day. Open **History** to continue an earlier chat.
6. **Grocery** – switch 3 / 7 / 30 days, set a weekly budget, tick items off. Everything is labelled as an AI estimate.
7. **Settings → Export 30-day plan** – prints a PDF you can use offline.
8. **Progress → Share my week** – generates a WhatsApp-ready image (no name or email on it).
9. Try **Settings → Text size**, the **theme** toggle and **اردو**.
10. From Day 20 a **Last ten nights** card appears on the odd nights.

## How the AI is used (and kept safe)

- **Rules decide, AI only reads and rewords.** Portions, safety limits and plan changes come from deterministic code (`lib/rules.ts`). The model only parses free text, voice or photos and rewords advice.
- **Local-first routes.** Simple requests are answered by our own parser with a 30-minute cache, with no AI call at all. Only the one sentence that needs it goes to Groq, never the name or email.
- **Validated output.** Foods must exist in the verified catalogue (`lib/foods.ts`), quantities are capped, and `sanitizeAI` drops unsafe or off-topic text.
- **Prompt-injection guards.** User text is treated as data; instructions hidden in text or photos cannot change the rules.
- **User confirms.** Nothing changes the plan until the user reviews and applies it.
- **Abuse limits.** Shared Postgres rate limits, origin guard, JSON error handler, CSP/HSTS headers.

## Architecture

```
artifacts/noor-pulse   Vite + React 19 front end (plain CSS), local-first state in localStorage
artifacts/api-server   Express 5 API (Next-style route handlers), Groq, Resend, Google sign-in
lib/db                 Drizzle ORM + Postgres (Neon)
```

Logic shared by both sides (`rules.ts`, `foods.ts`, `parse.ts`, `ask.ts`, `safety.ts`, i18n and more) has a **single source of truth** in `artifacts/noor-pulse/src/lib/`. The files in `artifacts/api-server/src/migrated/lib/` are one-line re-exports of those, so the browser and the server can never drift apart (`pnpm run lint` enforces this).

Deployed on Vercel (Build Output API via `artifacts/api-server/build-vercel.mjs`) with Neon Postgres. See [DEPLOY.md](DEPLOY.md).

## Run locally

```
pnpm install
cp .env.example .env     # add DATABASE_URL, GROQ_API_KEY, SESSION_SECRET
pnpm --filter @workspace/api-server run build && pnpm --filter @workspace/api-server run start
pnpm --filter @workspace/noor-pulse run dev
```

### Checks

```
pnpm run lint        # repo policy: env vars documented in .env.example, shared logic not duplicated, no secrets in source
pnpm run typecheck   # strict TypeScript for the web app, the API and the libs
pnpm run test        # unit tests in tests/ (rules, odd nights, Ask Noor, safety, catalogue) via node --test, no extra dependencies
pnpm run check       # all three
```

GitHub Actions (`.github/workflows/ci.yml`) runs lint, typecheck and tests on every push and pull request.

### Docker

`docker compose up --build` starts the API on http://localhost:8080 with a local Postgres (put your keys in `.env`). The web app is a static Vite build.

### Logging and health

The API logs structured JSON with pino (`LOG_LEVEL`, default `info`; request line and status per call, secrets and request bodies are never logged). `GET /api/healthz` returns `{"status":"ok"}` for uptime checks and the container health check.

Secrets live only in `.env` (git-ignored) and the Vercel environment settings.

## Features

Personalised 30-day plan · evening check-in adaptation with "Why am I seeing this?" · Ask Noor (text, voice, photo) with history · meal logging · grocery list with recipes, pantry and budget · 30-day PDF export · prayer, Sehri and Iftar times · weekly summary and WhatsApp share card · clinician PDF · period tracker · Last ten nights (lighter Iftar and unhurried Sehri on odd nights) · English/Urdu · light/dark theme · adjustable text size · guest mode.
