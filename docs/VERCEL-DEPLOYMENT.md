# Aurva — deploy static web to Vercel (temporary URL)

This guide deploys **only** the Expo **static web** output (`mobile/dist-web`). It does **not** deploy the Node API (`server/`). Do not put backend secrets in Vercel environment variables—only **`EXPO_PUBLIC_*`** values that are safe to embed in the public JavaScript bundle.

## Recommended approach

| Piece | Where |
|-------|--------|
| **Frontend** | **Vercel** — static hosting from `mobile/` with build `npm run export:web` |
| **Backend** | Later: Render, Railway, Cloud Run, etc., with `server/.env` on the host only |

## Prerequisites

- Git repo pushed to GitHub/GitLab/Bitbucket (or use Vercel CLI with local directory).
- **`mobile/.env.local`** contains **only** `EXPO_PUBLIC_*` (see `mobile/.env.example`). Never commit secrets.
- `mobile/vercel.json` is present (static export config, no secrets).

## Option A — Git integration (recommended)

1. Sign in at [vercel.com](https://vercel.com) (browser).
2. **Add New Project** → import the **Aurva** repository.
3. **Root Directory:** set to **`mobile`** (important for this monorepo).
4. **Framework Preset:** Vercel should detect static output from `vercel.json`; if not, choose **Other** and confirm:
   - **Install Command:** `npm ci`
   - **Build Command:** `npm run export:web`
   - **Output Directory:** `dist-web`
5. **Environment Variables** (Project → Settings → Environment Variables):
   - Add **`EXPO_PUBLIC_API_BASE_URL`** only when you have a **public** API URL (optional for first smoke test; app falls back to mock LLM if unset or unreachable).
   - Optionally add **`EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`** etc. for future OAuth (public IDs only).
   - **Do not** add `GEMINI_API_KEY`, `GOOGLE_APPLICATION_CREDENTIALS`, or any server-only secret.
6. **Deploy.** Vercel assigns a **`*.vercel.app`** preview/production URL you can open from another device.

**Temporary URL:** Every deployment gets a stable-enough URL on `*.vercel.app` without buying a domain. Preview deployments use a unique preview URL; Production uses your chosen production hostname (defaults to `project-name.vercel.app`).

## Option B — Vercel CLI (manual, from your machine)

Requires one-time browser login for `vercel login`.

```bash
cd mobile
npm ci
npm run export:web
npx vercel login
npx vercel
```

- First `npx vercel` creates a preview deployment and prints a **Preview URL**.
- For production alias on the default Vercel subdomain: `npx vercel --prod` (still no custom domain required).

**Do not** upload `server/.env`, `server/secrets/`, or `mobile/.env.local` if it contained anything other than `EXPO_PUBLIC_*`. The CLI uploads project files; keep secrets out of `mobile/` and use Vercel dashboard env for public vars only.

## Build locally (sanity check)

```bash
cd mobile
npm run typecheck
npm run export:web
```

Confirm `mobile/dist-web/index.html` exists. The `export:web` script also runs **`scripts/fix-web-import-meta.cjs`** so the bundle does not contain raw `import.meta` (which breaks static hosting). This matches what Vercel runs remotely.

## Environment variables (frontend only)

| Variable | When to set | Notes |
|----------|----------------|-------|
| `EXPO_PUBLIC_API_BASE_URL` | When your API is publicly reachable | Example: `https://your-api.example.com` (no trailing slash required by most clients; keep consistent with `llmService` usage). |
| `EXPO_PUBLIC_GOOGLE_*` | Future OAuth only | Public client IDs only. |

Expo **inlines** `EXPO_PUBLIC_*` at **build** time. Changing them in Vercel requires a **redeploy**.

### Setting `EXPO_PUBLIC_API_BASE_URL` later

1. Vercel → Project → **Settings** → **Environment Variables**.
2. Add or edit **`EXPO_PUBLIC_API_BASE_URL`** for **Preview** and/or **Production** as needed.
3. Trigger **Redeploy** (Deployments → … → Redeploy) so the bundle rebuilds with the new value.

Until this is set, the app still runs using **mock/offline** assistant behavior where implemented.

## Connect a custom domain later

1. Vercel → Project → **Settings** → **Domains**.
2. Add your domain; follow DNS instructions (when you purchase/configure DNS).
3. Update **`ALLOWED_ORIGINS`** on the API to include `https://your-domain.com` (see `server/.env.example`).

## Testing after deployment (temporary URL checklist)

Open the deployed **`https://….vercel.app`** (or preview URL) from **another device** (mobile browser or desktop).

- [ ] **Welcome** / auth stack loads (no white screen).
- [ ] **Mock sign up** or **mock log in** (or mock Google) completes and reaches **onboarding** or main app as expected.
- [ ] **Home** opens; send a text message (mock or API reply depending on env).
- [ ] **Meeting** screen opens; tapping record shows the **browser fallback** (recording not supported on web)—message should be clear, no crash.
- [ ] **History**, **People**, **Settings**, **Data & privacy** (and **Merge people** via People) open without red screen.
- [ ] **View source / Network:** confirm you do **not** see Gemini keys, service account JSON, or `server/.env` contents (only bundled JS and static assets).
- [ ] **Home mic:** same fallback as Meeting if applicable.

## CORS note (when API exists)

The static site origin will be `https://<something>.vercel.app`. Your **server** must list that exact origin in **`ALLOWED_ORIGINS`** or browser calls to `/api/v1/chat` will fail. Deploy API separately when ready.

## Files in this repo

| File | Purpose |
|------|--------|
| `mobile/vercel.json` | Tells Vercel to run `npm run export:web` and publish `dist-web/` |
| `docs/WEB-DEPLOYMENT.md` | General Expo web + export + security |
| `docs/DEPLOYMENT-CHECKLIST.md` | Broader web + API checklist |

## Troubleshooting

- **Wrong root:** If Root Directory is not **`mobile`**, the build will fail or publish the wrong folder.
- **Port / CI local dev:** See `docs/WEB-DEPLOYMENT.md` for local `expo start --web` (e.g. `CI=1` and `--port` if 8081 is busy).
- **White screen in browser:** Ensure you deployed after `npm run export:web` (includes `import.meta` fix). In DevTools console, there should be no `import.meta` syntax error.

## Security reminder

- **No** `GEMINI_API_KEY`, service account JSON, or `server/.env` in the Vercel project or in `mobile/` tracked files.
- If you ever pasted a secret into Vercel env by mistake, **remove** it and **rotate** the key in Google Cloud.
