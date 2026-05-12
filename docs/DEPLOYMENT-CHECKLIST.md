# Aurva — deployment checklist

Use this before and after you go live with **web**, **API**, and optional **mobile** builds. This is a checklist only; it does not deploy anything by itself.

## Frontend (Expo web static build)

- [ ] **`mobile/.env.local`** contains **only** `EXPO_PUBLIC_*` keys (no Gemini, no service account paths, no `GOOGLE_CLOUD_PROJECT_ID` in the mobile tree).
- [ ] **`mobile/.env.example`** matches the intended public variable set.
- [ ] **`npm run typecheck`** passes in `mobile/`.
- [ ] **`npm run export:web`** completes and produces **`mobile/dist-web/`**.
- [ ] **`dist-web/`** is **not** committed (see **`mobile/.gitignore`**).
- [ ] Production **`EXPO_PUBLIC_API_BASE_URL`** points to the **public HTTPS** API origin.
- [ ] You understand **browser mic** is limited today; Home/Meeting voice uses a **typed fallback** on web (see **`docs/WEB-DEPLOYMENT.md`**).

## Backend (Aurva API)

- [ ] **`server/.env`** (not committed) populated from **`server/.env.example`** with real secrets on the host only.
- [ ] **`GEMINI_API_KEY`** set if you use `/api/v1/chat` and `/api/v1/synthesize`.
- [ ] **`GOOGLE_APPLICATION_CREDENTIALS`** points to a JSON file under **`server/secrets/`** on the server (never under `mobile/`).
- [ ] **`npm run typecheck`** passes in `server/`.
- [ ] **`PORT`** and process manager (systemd, Docker, platform port) configured.
- [ ] **`NODE_ENV=production`** set in production so CORS defaults are strict until **`ALLOWED_ORIGINS`** is set.

## Domain and TLS

- [ ] **DNS** A/AAAA or CNAME records point to your web host and (separately) API host if split.
- [ ] **HTTPS** certificates installed for both web app and API (Let’s Encrypt, managed certs, etc.).
- [ ] **No mixed-content** calls: HTTPS page must call **HTTPS** API (`EXPO_PUBLIC_API_BASE_URL`).

## `ALLOWED_ORIGINS` (CORS)

- [ ] **Development:** `ALLOWED_ORIGINS` includes every browser origin you use (Expo web URLs with correct **scheme, host, and port**).
- [ ] **Production:** explicit list of your **production web origin(s)** only (no wildcard in prod unless you fully understand the tradeoff documented in `server/src/index.ts`).
- [ ] After changing origins, **restart** the API and verify browser preflight from the deployed URL.

## Environment variables (summary)

| Location | Allowed |
|----------|---------|
| `mobile/.env.local` | `EXPO_PUBLIC_*` only |
| `server/.env` | `GEMINI_API_KEY`, `GOOGLE_*`, `PORT`, `ALLOWED_ORIGINS`, etc. |

## Smoke tests after deployment

- [ ] Open web app → **Welcome** → mock sign-up or login → **onboarding** → main app.
- [ ] **Home:** send a text message; if API configured, confirm reply; if not, confirm mock/offline message.
- [ ] **Meeting / Home mic:** on web, confirm **fallback** alert (no crash); on device, confirm **recording** still works.
- [ ] **History → Conversation detail** opens; privacy toggles and back navigation work.
- [ ] **People**, **Merge people**, **Settings**, **Data & privacy** screens load without red screen.
- [ ] **API health:** `GET /health` on deployed API returns JSON with `ok: true`.
- [ ] **CORS:** browser network tab shows successful calls from web origin to API (no blocked-by-CORS on `/api/v1/chat` if used).

### Temporary Vercel URL (frontend-only)

Use the checklist in **`docs/VERCEL-DEPLOYMENT.md`** (section *Testing after deployment*) when the SPA is hosted on **`*.vercel.app`** without a custom domain.

## Post-deploy

- [ ] Enable **error logging** / APM on API and optional web analytics as you prefer.
- [ ] Rotate any key that was ever in the wrong file, chat log, or git history.
