import { getExpoPublicApiBase } from '../config/publicEnv';

/** Exchange Google ID token for Aurva JWT (requires `DATABASE_URL` + `JWT_SECRET` on server). */
export async function exchangeGoogleIdTokenForAurvaJwt(idToken: string): Promise<{ token: string; user: { id: string; email: string } }> {
  const base = getExpoPublicApiBase();
  if (!base) {
    throw new Error('EXPO_PUBLIC_API_BASE_URL is not set');
  }
  const res = await fetch(`${base}/api/v1/auth/google/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  const data = (await res.json()) as { token?: string; user?: { id: string; email: string }; error?: string };
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : `HTTP ${res.status}`);
  }
  if (!data.token || !data.user) {
    throw new Error('Invalid response from Aurva auth');
  }
  return { token: data.token, user: data.user };
}

export async function remoteEmailRegister(
  email: string,
  password: string,
): Promise<{ token: string; user: { id: string; email: string } }> {
  const base = getExpoPublicApiBase();
  if (!base) throw new Error('EXPO_PUBLIC_API_BASE_URL is not set');
  const res = await fetch(`${base}/api/v1/auth/email/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = (await res.json()) as { token?: string; user?: { id: string; email: string }; error?: string };
  if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
  if (!data.token || !data.user) throw new Error('Invalid register response');
  return { token: data.token, user: data.user };
}

export async function remoteEmailLogin(
  email: string,
  password: string,
): Promise<{ token: string; user: { id: string; email: string } }> {
  const base = getExpoPublicApiBase();
  if (!base) throw new Error('EXPO_PUBLIC_API_BASE_URL is not set');
  const res = await fetch(`${base}/api/v1/auth/email/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = (await res.json()) as { token?: string; user?: { id: string; email: string }; error?: string };
  if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
  if (!data.token || !data.user) throw new Error('Invalid login response');
  return { token: data.token, user: data.user };
}

export async function syncPushAurva(aurvaJwt: string, scopes: Record<string, unknown>): Promise<void> {
  const base = getExpoPublicApiBase();
  if (!base) throw new Error('EXPO_PUBLIC_API_BASE_URL is not set');
  const res = await fetch(`${base}/api/v1/auth/sync/push`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${aurvaJwt}` },
    body: JSON.stringify({ scopes }),
  });
  if (!res.ok) {
    const j = (await res.json()) as { error?: string };
    throw new Error(j.error ?? `HTTP ${res.status}`);
  }
}

export async function syncPullAurva(aurvaJwt: string): Promise<Record<string, unknown>> {
  const base = getExpoPublicApiBase();
  if (!base) throw new Error('EXPO_PUBLIC_API_BASE_URL is not set');
  const res = await fetch(`${base}/api/v1/auth/sync/pull`, {
    headers: { Authorization: `Bearer ${aurvaJwt}` },
  });
  const data = (await res.json()) as { scopes?: Record<string, unknown>; error?: string };
  if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
  return data.scopes ?? {};
}
