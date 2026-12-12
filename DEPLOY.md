# Deploying Noor Pulse on Vercel

One Vercel project serves both parts:

- the React front end (static files from `artifacts/noor-pulse`), and
- the Express API (`artifacts/api-server`), bundled into a single serverless function that answers every `/api/*` request.

`vercel.json` runs `pnpm run build:vercel`, which builds both and writes Vercel's Build Output (`.vercel/output`).

## 1. Database (needed for accounts and sync)

Guest mode and the AI features work without a database. Accounts, sign-in and saved data need Postgres.

1. Create a free Postgres on [Neon](https://neon.tech) (or Supabase). Copy the **pooled** connection string.
2. That string is your `DATABASE_URL`. The tables are created automatically on the first request.

## 2. Create the Vercel project

1. Push this repo to GitHub (already done), then in Vercel choose **Add New → Project** and import it.
2. Leave **Framework Preset** as *Other* and the root directory as the repo root. The install and build commands come from `vercel.json`.
3. Add these **Environment Variables** (Production and Preview):

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | for accounts | Postgres connection string from step 1 |
| `GROQ_API_KEY` | for AI | meal reading, Ask Noor, photos, summaries |
| `SESSION_SECRET` | recommended | 16+ random characters; keeps sign-ins valid across redeploys |
| `APP_URL` | for Google sign-in | your site's origin, e.g. `https://noor-pulse.vercel.app` (no trailing slash) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | optional | enables "Continue with Google" |
| `RESEND_API_KEY`, `MAIL_FROM` | optional | password-reset emails |
| `GROQ_MODEL`, `GROQ_VISION_MODEL` | optional | override the default models |

4. Deploy.

## 3. Google sign-in (optional)

Live site: `https://noor-pulse.vercel.app` (pushes to `main` deploy automatically).

In the Google Cloud console, add this to the OAuth client's **Authorized redirect URIs**:

```
https://noor-pulse.vercel.app/api/auth/google/callback
```

Also add `https://noor-pulse.vercel.app` under **Authorized JavaScript origins**. If the OAuth consent screen is in *Testing*, add your Google account under **Test users** or publish the app.

## Notes

- Never commit `.env`; set secrets in the Vercel dashboard.
- The API function has a 60-second limit; photo and prescription reading is the slowest call. Free Groq tiers allow only a couple of photos per minute.
- Rate limits and the AI answer cache live in each function instance's memory, so they are per instance rather than global.
- Check the build locally (Linux/macOS, or WSL): `pnpm install && pnpm run build:vercel`, then look in `.vercel/output`.
- Replit still works: `PORT` and `BASE_PATH` are only read when they are set.
