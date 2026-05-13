# Live web QA checklist — Aurva

Use the **static export** (`npm run export:web` → `dist-web/`) for parity with Vercel. Dev `expo start --web` may show `import.meta` parse issues in some browsers — prefer the export for QA.

## Preconditions

- [ ] `mobile/.env.local` (not committed) sets `EXPO_PUBLIC_API_BASE_URL=https://aurva-api.onrender.com` for live API tests.
- [ ] Hard refresh or private window when switching env or after deploy.

## Smoke tests

### Public / auth

- [ ] **Landing** — headline, feature cards, CTAs, footer / Beta label.
- [ ] **Get started** → Sign up; validation + inline errors; Create account works.
- [ ] **Log in** → invalid / valid credentials; Forgot password shows “Coming soon”.
- [ ] **Continue with Google** — mock sign-in completes; returns to app after onboarding if needed.
- [ ] **Returning session** — refresh keeps authenticated user in app (persisted).
- [ ] **Log out** — returns to auth stack / landing path.
- [ ] **Clear local app data** (Settings) — resets to landing; no crash.

### Drawer

- [ ] **Home** — chat send; confirmation queue shows seed + meeting items after synthesis; Confirm on task/calendar adds local row (Tasks / Reminders).
- [ ] **Meeting** — web demo transcript → Synthesize → pending confirmations; recording message for web is visible where applicable.
- [ ] **Search, History, People, Tasks, Reminders, Dashboard, Projects, Settings** — each opens without blank screen.

### Stack / modals

- [ ] **Conversation detail** (from History) opens.
- [ ] **Person profile**, **Merge people**, **User profile**, **Data privacy** open and back navigation works.

## Technical checks

- [ ] No **Ionicons** 404 (fonts load).
- [ ] No raw **`import.meta`** in exported `_expo/static/js/web/*.js` (script runs after `fix-web-import-meta`).
- [ ] No **React #185** after: login → drawer → Home → Meeting → synthesize → Home → Settings → logout (if #185 appears, capture stack from non-minified dev build).

## Known limitations (communicate in demos)

- **Web recording** — not available; copy directs users to mobile.
- **Auth** — mock / local only; not multi-device identity.
- **STT** — mock on web; server transcribe is optional (see `docs/STT-PLAN.md`).
- **Google** — not connected for sync; see `docs/GOOGLE-INTEGRATION-PLAN.md`.
- **Android Play / custom domain** — excluded from current track.
