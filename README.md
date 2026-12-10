# Ramadan Sync (Noor Pulse)

AI-powered Ramadan energy, nutrition & health companion for Pakistani users. Next.js 14 + TypeScript, Groq for language understanding, deterministic rules for calculations and safety.

Flow: profile → 30-day plan → natural-language meal log → daily check-in → transparent adjustments ("Why am I seeing this?").

## Run on Replit
1. Import this GitHub repo into Replit (Node.js / Next.js is detected; `.replit` is included).
2. Add a **Secret**: `GROQ_API_KEY` (optional `GROQ_MODEL`, default `openai/gpt-oss-120b`).
3. Press **Run** (`npm run dev`, port 3000). For deployment, the `.replit` build/run commands are set.

## Run locally
```
npm install
cp .env.example .env   # put your GROQ_API_KEY in it
npm run dev
```
Without a key the app still works: meal parsing falls back to a local catalogue matcher.

## Architecture
- `lib/rules.ts` – Mifflin-St Jeor estimate, 30-day plan generator, adaptive rules (deterministic)
- `lib/foods.ts` – curated Pakistani food catalogue (nutrition source of truth)
- `lib/safety.ts` – clinician/urgent copy, AI output sanitizer (blocks medication/diagnosis/fasting-eligibility text)
- `lib/groq.ts` – server-only Groq client (12s timeout, graceful fallback)
- `app/api/*` – `profile`, `plan/generate`, `plan/adapt`, `meal/parse` (all validate input; AI output is untrusted and checked against catalogue IDs)
- `components/*` – UI; data persists in `localStorage` (use synthetic demo data only)

## Safety
Wellness and education tool only. It never decides fitness to fast, never gives medication advice, and routes diabetes/hypertension/other conditions to clinician guidance. Calories are estimates from a small catalogue and user-confirmed portions.
