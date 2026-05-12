# Aurva — web deployment (Expo)

This document describes how to run Aurva in a **browser**, export a **static web** build, and what to plan for when you deploy (without buying a domain or going live in this step).

## Principles

- **Backend secrets never belong in the mobile app tree.** Use **`server/.env`** for `GEMINI_API_KEY`, `GOOGLE_APPLICATION_CREDENTIALS`, STT keys, etc. The Expo app should only use **`EXPO_PUBLIC_*`** in `mobile/.env.local` (see `mobile/.env.example`).
- The web client talks to your API using **`EXPO_PUBLIC_API_BASE_URL`** (same as native). LLM calls stay on the server; the bundle must not embed Gemini or service-account material.

## Run in the browser locally

From the **`mobile/`** directory:

```bash
npm run web
```

Equivalent:

```bash
npx expo start --web
```

- Expo loads **`mobile/.env.local`** and exposes only variables prefixed with **`EXPO_PUBLIC_`** to the app at build time.
- If the default port (**8081**) is busy, Expo may prompt for another port. In **CI / non-interactive** environments, set **`CI=1`** and pass **`--port <port>`** (for example `8767`) so Metro can start without prompts.
- Open the URL Metro prints (typically `http://localhost:8081` or your chosen port) in a **modern Chromium- or Safari-based** browser.

## Static web export

From **`mobile/`**:

```bash
npm run export:web
```

This runs:

```bash
expo export --platform web --output-dir dist-web
```

Then **`scripts/fix-web-import-meta.cjs`** rewrites any remaining `import.meta` in the web JS bundle (Metro serves it as a classic script; Zustand’s middleware references `import.meta.env` for optional devtools, which would otherwise white-screen the app).

### Generated output (`dist-web/`)

Typical contents include:

- **`index.html`** — entry HTML for the static site.
- **`_expo/static/js/web/`** — bundled JavaScript (large hashed filename).
- **`metadata.json`** — Expo export metadata.
- **`favicon.ico`** and copied **font/icon assets** referenced by the bundle.

Treat **`dist-web/`** as a **build artifact**: do not commit it (it is listed in **`mobile/.gitignore`**). It can embed **`EXPO_PUBLIC_*`** values from the machine that ran the export.

## Environment variables for web

| Variable | Where | Purpose |
|----------|--------|---------|
| `EXPO_PUBLIC_API_BASE_URL` | `mobile/.env.local` | Origin of the Aurva API (e.g. `http://localhost:8787`) for chat/synthesis |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | optional, future OAuth | Public web OAuth client id only |
| `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` | optional | Reserved for native Android OAuth |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | optional | Reserved for native iOS OAuth |

Do **not** put `GEMINI_API_KEY`, `GOOGLE_APPLICATION_CREDENTIALS`, `GOOGLE_CLOUD_STT_API_KEY`, `GOOGLE_CLOUD_PROJECT_ID`, `JWT_SECRET`, or `ENCRYPTION_KEY` in **`mobile/.env.local`**.

## Browser microphone limitations

- **Meeting and Home voice capture** use **`expo-audio`** with a native-only path in this project. On **web**, `isNativeRecordingSupported()` is false: the app shows a **clear fallback** (alert) and users can still **type** messages.
- **HTTPS**: Browsers only expose microphone APIs on **secure contexts** (`https://` or `http://localhost`). When you host the web build on a real domain, serve it over **HTTPS** so future mic features can work.
- **Native iOS/Android recording is unchanged** by the web branch; continue testing on devices for real audio.

## CORS and `ALLOWED_ORIGINS` (backend)

The server (`server/src/index.ts`) uses **`ALLOWED_ORIGINS`** (comma-separated list) for browser CORS.

- **Local web + API:** include the Expo web origin, for example `http://localhost:8081`, `http://localhost:8767`, or whatever port Metro uses, **and** your API origin if needed. See comments in **`server/.env.example`**.
- **Production:** set **`ALLOWED_ORIGINS=https://your-app.example.com`** (your deployed SPA origin only). Avoid `*` in production.

## Deploy to Vercel (temporary `*.vercel.app` URL)

Step-by-step (Git or CLI), env vars, post-deploy tests, and CORS notes:

- **`docs/VERCEL-DEPLOYMENT.md`**

Short summary: set Vercel **Root Directory** to **`mobile`**, build **`npm run export:web`**, output **`dist-web`**, and add only **`EXPO_PUBLIC_*`** variables in the Vercel dashboard.

## Deploy to EAS Hosting (later, if suitable)

If you adopt **Expo Application Services** for web hosting:

1. Configure **`eas.json`** and an EAS project when you are ready (not required for local export today).
2. Use EAS documentation for **web deployments** and environment **secrets** vs **public env** for `EXPO_PUBLIC_*`.
3. Same rules apply: **no Gemini or service-account keys** in Expo public env; backend holds secrets.

## Related docs

- **`docs/VERCEL-DEPLOYMENT.md`** — Vercel-only: static `dist-web`, temporary URL, CLI/Git steps.
- **`docs/DEPLOYMENT-CHECKLIST.md`** — pre-flight checklist for web + API + domain.
- **`docs/SECURITY-NOTES.md`** — where secrets live and client/server split.
