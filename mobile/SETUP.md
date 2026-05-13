# Aurva — setup

This is the Expo client (mobile + web). It needs an Aurva backend and (for
real Google sign-in) Google OAuth client IDs.

## 1. Install

```sh
cd mobile
npm install
cp .env.example .env.local
```

Edit `.env.local` and fill in what you have. The app works with no env at
all (dev mode, mock email/password, Google sign-in disabled), or fully
configured with backend + Google.

## 2. Run the web app

```sh
npm run web
```

Opens at <http://localhost:8081>. The landing page is the public entry — no
sign-in required to view it. Click **Get started** → sign-up form. Click
**Log in** → sign-in form. Click **Continue with Google** → real OAuth if
client IDs are set, otherwise the button is disabled with a setup note.

## 3. Run the mobile app

```sh
npm run ios        # iOS simulator
npm run android    # Android emulator / device
npm start          # Expo dev menu (then pick a target)
```

## 4. Configure Google sign-in

You need OAuth 2.0 Client IDs from Google Cloud Console.

1. Go to <https://console.cloud.google.com/apis/credentials> and select (or
   create) your project.
2. Configure **OAuth consent screen** → External, app name "Aurva", add your
   email as a Test user.
3. **Credentials → Create credentials → OAuth client ID**:
   - **Web application** — name `Aurva Web`. Authorized JavaScript origins
     and redirect URIs: `http://localhost:8081`,
     `http://localhost:19006`, and your production URL
     (e.g. `https://<app>.onrender.com`). The resulting Client ID becomes
     `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`.
   - **iOS** — bundle ID `com.aurva.mobile`. Becomes
     `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`.
   - **Android** — package `com.aurva.mobile` + SHA-1 fingerprint of your
     debug/release keystore. Becomes `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`.

Drop the values into `.env.local`, restart the dev server. The "Continue
with Google" button is now live.

## 5. Configure the backend (Render)

Aurva calls the backend for:

- Real email/password auth (`/api/v1/auth/email/register`,
  `/api/v1/auth/email/login`)
- Google ID-token exchange for an Aurva session JWT
  (`/api/v1/auth/google/login`)
- LLM chat replies (`/api/v1/chat`)
- Meeting synthesis (`/api/v1/synthesize`)
- Speech-to-text (`/api/v1/transcribe`)
- Google writes (Calendar, Tasks) via the user's OAuth access token

Set `EXPO_PUBLIC_API_BASE_URL` to your Render URL (no trailing slash) and
set `EXPO_PUBLIC_REMOTE_AUTH=true` to switch sign-up/login from mock to
real backend.

**Render free-tier note:** the service sleeps after ~15 min idle and takes
~30s to wake. The first request after a sleep can time out — pay for an
always-on instance, or expect occasional cold-start delays.

## 6. Build for production

```sh
npm run typecheck          # required before commit
npm run export:web         # static web build → ./dist-web (Vercel uses this)
npm run eas:build:ios      # iOS via EAS Build
npm run eas:build:android  # Android via EAS Build
```

## 7. Dev mode vs. configured mode

| Capability             | Dev mode (no env)         | Configured (`.env.local` set)   |
| ---------------------- | ------------------------- | ------------------------------- |
| Landing / auth screens | ✓ visible                 | ✓ visible                       |
| Email sign-up / login  | Mock, on-device           | Real, backend                   |
| Google sign-in         | Button disabled + hint    | Real OAuth                      |
| Chat replies           | Setup message only        | Real LLM via backend            |
| Meeting transcription  | Local mock pipeline       | Real STT via backend            |
| Meeting synthesis      | Mock JSON                 | Real LLM JSON                   |
| Google Calendar/Tasks  | Local-only confirmations  | Real Google writes via backend  |
| Wiki                   | Local markdown on device  | Local + optional Drive sync     |

## Troubleshooting

- **"Backend not configured" messages** — set `EXPO_PUBLIC_API_BASE_URL` and
  restart the dev server.
- **Google button is disabled** — set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` (for
  web) and restart.
- **Login works but every action fails with a 401** — your JWT is missing.
  Cold starts intentionally drop the JWT (it's not persisted); sign in
  again. For long-lived sessions, integrate `expo-secure-store`.
- **"redirect_uri_mismatch" from Google** — add your current dev/prod URL to
  the OAuth client's Authorized redirect URIs in Google Cloud Console.
