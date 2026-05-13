# Android / Play Store release (Aurva)

Operational guide for shipping the Expo app (`mobile/`) to Google Play. This does not perform store submission for you.

## Prerequisites

1. **Google Play Console** account and an app listing (or internal testing track).
2. **EAS** (Expo Application Services) configured: `npm run eas:configure` in `mobile/` once per project; `eas.json` profiles for `preview` / `production`.
3. **Signing:** Play App Signing with an upload key managed via EAS credentials (recommended) or your own keystore.

## Build

- From `mobile/`: `npm run eas:build:android` (or your chosen EAS profile).
- Ensure **production** env for the client: `EXPO_PUBLIC_API_BASE_URL`, optional `EXPO_PUBLIC_REMOTE_AUTH`, `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`, and `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` as required by your OAuth setup.

## Store listing

- **Privacy policy URL** — required; must match what you declare for microphone, network, and optional Google APIs.
- **Data safety** form — declare data sent to your backend and third parties (Google STT, Gemini, etc.) consistently with `docs/SECURITY-NOTES.md` and your live policy.

## OAuth

- In Google Cloud Console, register the **Android client** with package `com.aurva.mobile` (see `app.json`) and the **SHA-1** from your Play signing or debug keystore as required by Google Sign-In.

## Post-release

- Use **staged rollouts** and Play **pre-launch reports** where possible.
- Keep **server** `ALLOWED_ORIGINS` updated if the public web app origin changes.
