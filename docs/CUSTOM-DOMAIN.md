# Custom domain (Aurva web + API)

Use this checklist when you move off default hosting URLs (e.g. Render / Vercel subdomains) to your own domain.

## API (Node server on Render or similar)

1. Add your **custom hostname** in the host dashboard and point **DNS** (usually a `CNAME`) to the platform target they provide.
2. Enable **HTTPS** (managed certificates are typical on Render/Fly/etc.).
3. Set **`ALLOWED_ORIGINS`** on the server to the exact browser origins that will call the API (scheme + host + port), comma-separated, e.g. `https://app.example.com,https://www.example.com`.
4. Set **`EXPO_PUBLIC_API_BASE_URL`** in the mobile/web build to `https://api.example.com` (no trailing slash).

## Web (Expo static export on Vercel/Netlify/S3+CloudFront)

1. Configure the **apex** or **www** host in the static host; attach TLS.
2. Add the same host(s) to **`ALLOWED_ORIGINS`** on the API so browser `fetch` calls succeed.
3. For **Google OAuth (web)**, register the deployed **JavaScript origin** and **redirect URI** in Google Cloud Console for your **Web client ID** (`EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`).

## Cookies / auth

- Aurva **JWT** from `/api/v1/auth/*` is stored in the client app (AsyncStorage / memory). No cookie domain work is required unless you add cookie-based sessions later.

Purchasing the domain and DNS propagation are **account operations** outside this repo.
