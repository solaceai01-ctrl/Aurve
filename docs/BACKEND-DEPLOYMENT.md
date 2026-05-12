# Aurva backend deployment (`server/`)

This guide deploys **only** the Express API in `server/` so the public web app at **https://dist-web-azure.vercel.app** can call **Gemini** for chat and meeting synthesis. The Gemini API key stays **on the server**; the frontend uses **`EXPO_PUBLIC_API_BASE_URL`** only (no `GEMINI_API_KEY` in mobile or Vercel).

**Not in scope for this phase:** Google OAuth, Drive/Docs/Calendar/Tasks, real STT, and any new product flows.

---

## Recommended host: **Render** (Web Service)

**Why Render:** Connect a repo (or deploy manually), pick **Node**, set `server/` as the root directory, add environment variables in the dashboard, and you get HTTPS and a stable public URL with minimal configuration. No container file is required for the current stack (`npm start` runs `tsx` on `src/index.ts`).

**Alternatives:**

| Platform        | When to use it |
|----------------|----------------|
| **Railway**    | Very fast setup and good DX; pricing differs from Render’s free tier. |
| **Cloud Run**  | You already standardize on GCP and want IAM, autoscaling, and a Dockerfile-based deploy. More steps than Render for a single Node service. |

The server code is the same on all three; only the **build/start commands** and **where you paste env vars** change.

---

## What the server exposes

| Method | Path | Purpose |
|--------|------|---------|
| `GET`  | `/health` | Liveness + `geminiConfigured` (boolean; does **not** echo the key). |
| `POST` | `/api/v1/chat` | JSON body `{ "text": string }` → `{ "reply": string }`. |
| `POST` | `/api/v1/synthesize` | JSON body `{ "segments": array }` → `{ "text": string }` (raw model JSON string). |

CORS is driven by **`ALLOWED_ORIGINS`** (comma-separated list) or legacy **`CORS_ORIGINS`**. See `server/src/index.ts` (`corsOptions()`). In **production** (`NODE_ENV=production`), you **must** set `ALLOWED_ORIGINS` to your real frontend origin(s), or browser calls from Vercel will be rejected.

**Production example (public web only):**

```text
ALLOWED_ORIGINS=https://dist-web-azure.vercel.app
```

To allow **local** Expo web as well during development:

```text
ALLOWED_ORIGINS=https://dist-web-azure.vercel.app,http://localhost:8081,http://127.0.0.1:8081
```

Use **exact** origins (scheme + host + optional port). Do not add a trailing slash to the origin string.

---

## Required environment variables (backend only)

Set these in the **hosting provider’s** environment UI (or secret store), **not** in Vercel’s frontend env except as noted below for the separate public URL.

| Variable | Required | Notes |
|----------|----------|--------|
| `GEMINI_API_KEY` | **Yes** | Google AI Studio / Gemini API key. **Never** commit or expose to the frontend. |
| `NODE_ENV` | **Yes** for prod | Set to `production` so CORS uses the strict production rules. |
| `ALLOWED_ORIGINS` | **Yes** for prod | e.g. `https://dist-web-azure.vercel.app` |
| `PORT` | Usually automatic | Render/Railway inject `PORT`. Locally defaults to `8787` in code if unset. |

**Optional** (see `server/.env.example` — used by future features, not required for chat/synthesis today):

- `GOOGLE_CLOUD_PROJECT_ID`, `GOOGLE_APPLICATION_CREDENTIALS`, `GOOGLE_CLOUD_STT_API_KEY`, etc.

---

## Deploy on Render — Option A: Blueprint (`render.yaml`)

The repo root includes **`render.yaml`**, which defines a **Web Service** with `rootDir: server`, `npm ci`, `npm start`, `/health` checks, and env vars. `GEMINI_API_KEY` uses **`sync: false`** so Render prompts you to enter it in the dashboard (it is never stored in git).

1. Commit and push **`render.yaml`** (and the rest of the repo) to GitHub or GitLab.
2. Open [Render](https://dashboard.render.com) → **New** → **Blueprint** → connect the repository → confirm the plan.
3. When prompted, set **`GEMINI_API_KEY`** in the UI (paste from Google AI Studio / your secret manager — not from chat).
4. Deploy finishes → copy the service URL (e.g. `https://aurva-api.onrender.com`).

---

## Deploy on Render — Option B: Web Service (dashboard only)

> Complete these in the Render dashboard (browser login required).

1. Push `server/` to a Git repository Render can access (or use Render’s other deploy paths if you prefer).
2. **New** → **Web Service** → connect the repo.
3. **Root Directory:** `server`
4. **Runtime:** Node (match the version in `server/package.json` / your local Node LTS, e.g. 22.x if you use that).
5. **Build Command:** `npm ci` (or `npm install` if you do not commit a lockfile strategy you trust).
6. **Start Command:** `npm start`  
   (runs `node --import tsx src/index.ts`.)
7. **Environment** → add:
   - `GEMINI_API_KEY` = *(your key)*
   - `NODE_ENV` = `production`
   - `ALLOWED_ORIGINS` = `https://dist-web-azure.vercel.app`
   - Leave **`PORT`** unset unless Render docs say otherwise (Render sets it).
8. Create the service and wait until the service URL is live, e.g. `https://aurva-api.onrender.com` (your URL will differ).

**Cold starts:** On the free tier, the first request after idle may take tens of seconds.

---

## Deploy on Railway (outline)

1. New project → deploy from GitHub, select the repo.
2. Set the service **root** to `server` (or monorepo path equivalent).
3. **Start command:** `npm start`
4. Add the same env vars as in the table above.
5. Copy the generated **public HTTPS URL** for the service.

---

## Deploy on Google Cloud Run (outline)

1. Add a **`Dockerfile`** in `server/` (not included by default) that installs dependencies and runs `npm start`, listening on `PORT`.
2. Build and push an image, then deploy to Cloud Run with **min instances** if you want to avoid cold-start latency.
3. Set **`GEMINI_API_KEY`**, **`NODE_ENV=production`**, and **`ALLOWED_ORIGINS`** as Cloud Run environment variables or Secret Manager references.

This is more moving parts than Render for a first backend deploy.

---

## Test the deployed API

Replace `https://YOUR-BACKEND.example.com` with your real backend origin (no trailing slash).

### Health (no `Origin` header — always allowed by current CORS logic)

```bash
curl -sS "https://YOUR-BACKEND.example.com/health"
```

Expect JSON like: `{"ok":true,"service":"aurva-api","geminiConfigured":true,...}`  
If `geminiConfigured` is `false`, `GEMINI_API_KEY` is missing or empty on the server.

### Chat (curl has no browser `Origin` — allowed)

```bash
curl -sS -X POST "https://YOUR-BACKEND.example.com/api/v1/chat" \
  -H "Content-Type: application/json" \
  -d "{\"text\":\"Say hello in one sentence.\"}"
```

Expect: `{"reply":"..."}`  
A `502` with an `error` field usually means Gemini rejected the request (key, quota, or model).

### Synthesize (minimal valid body)

```bash
curl -sS -X POST "https://YOUR-BACKEND.example.com/api/v1/synthesize" \
  -H "Content-Type: application/json" \
  -d "{\"segments\":[{\"id\":\"s1\",\"startTime\":\"0:00\",\"endTime\":\"0:05\",\"speakerLabel\":\"A\",\"text\":\"We agreed to ship Friday.\"}]}"
```

Expect: `{"text":"...\"}"`  (string may be JSON inside `text`).

### CORS from the browser (simulated)

Browser requests from **https://dist-web-azure.vercel.app** send `Origin: https://dist-web-azure.vercel.app`. That value must appear in **`ALLOWED_ORIGINS`**.

Quick check from a machine (sends `Origin`):

```bash
curl -sS -I -X OPTIONS "https://YOUR-BACKEND.example.com/api/v1/chat" \
  -H "Origin: https://dist-web-azure.vercel.app" \
  -H "Access-Control-Request-Method: POST"
```

You should see **`Access-Control-Allow-Origin: https://dist-web-azure.vercel.app`** (or the preflight response your stack returns) when configuration is correct.

---

## Connect the frontend (no secrets on Vercel)

The mobile app reads **`EXPO_PUBLIC_API_BASE_URL`** at **build time** (inlined into the JS bundle). It must be the **origin only** (no path), for example:

```text
EXPO_PUBLIC_API_BASE_URL=https://YOUR-BACKEND.example.com
```

The client calls `${EXPO_PUBLIC_API_BASE_URL}/api/v1/chat` and `.../api/v1/synthesize` (see `mobile/src/services/llmService.ts`).

**Do not** set `GEMINI_API_KEY` in `mobile/.env*`, Expo, or Vercel frontend env.

### Option A — Rebuild and redeploy the static web app locally

1. In `mobile/.env.local` (or your CI secret store for **non-secret** public URLs only), set:
   - `EXPO_PUBLIC_API_BASE_URL=https://YOUR-BACKEND.example.com`
2. From `mobile/`:

   ```bash
   npm run typecheck
   npm run export:web
   npx vercel deploy ./dist-web --prod --yes
   ```

3. Open **https://dist-web-azure.vercel.app** and exercise flows that hit the assistant / synthesis.

### Option B — Vercel Git integration (if you build on Vercel)

Add **`EXPO_PUBLIC_API_BASE_URL`** in the Vercel project’s **Environment Variables** for **Production** (and Preview if needed). It is a **public** URL, not a Gemini key. Trigger a new deployment so the bundle is rebuilt.

---

## Local verification (before cloud deploy)

From `server/`:

```bash
npm run typecheck
npm start
```

With `GEMINI_API_KEY` in `server/.env` (gitignored), `GET http://localhost:8787/health` should show `geminiConfigured: true`.

---

## Security checklist

- [ ] `GEMINI_API_KEY` only on the **backend** host.
- [ ] `ALLOWED_ORIGINS` lists only origins you control (production web + optional local dev).
- [ ] No `GEMINI_API_KEY` in `mobile/`, Vercel frontend env, or client bundles.
- [ ] Do not commit `server/.env` or `server/secrets/`.

---

## Troubleshooting

| Symptom | Likely cause |
|---------|----------------|
| Browser network error / CORS | `ALLOWED_ORIGINS` missing or wrong origin; or `NODE_ENV` not `production` with misaligned expectations. |
| `geminiConfigured: false` on `/health` | `GEMINI_API_KEY` not set in the **running** service environment. |
| `502` from `/api/v1/chat` | Invalid key, billing, or model availability — read `error` in JSON and server logs. |
| Works in curl, fails in browser | Almost always **CORS** / wrong `Origin` vs `ALLOWED_ORIGINS`. |

---

## Related files

- `server/package.json` — scripts: `dev`, `start`, `typecheck`
- `server/src/index.ts` — Express, CORS, routes
- `server/src/gemini.ts` — Gemini HTTP calls (key from env only)
- `server/.env.example` — template for local secrets and optional future vars
