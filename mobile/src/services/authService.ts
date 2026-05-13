/**
 * Mock/local authentication only. TODO: replace with real backend (REST, Supabase, Auth0, etc.).
 * Do not persist passwords to disk; in-memory registry is session-only and resets on app reload.
 * The app may persist `AuthUser` + `isAuthenticated` via AsyncStorage (see `useAppStore`); that is
 * not a password store — after a cold start, email/password login only works for accounts created
 * in the current process unless the user was already restored as signed in.
 */
import type { AuthUser } from '../types';

export type SignUpInput = {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export type SignUpResult =
  | { ok: true; user: AuthUser }
  | { ok: false; error: string; field?: 'fullName' | 'email' | 'password' | 'confirmPassword' };

export type LoginResult =
  | { ok: true; user: AuthUser }
  | { ok: false; error: string; field?: 'email' | 'password' };

/** In-memory “accounts” for mock email/password auth (dev only). */
const mockAccounts = new Map<string, { name: string; password: string }>();

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function avatarInitialFromName(name: string): string {
  const t = name.trim();
  if (!t) return '?';
  return t[0]!.toUpperCase();
}

function makeAuthUser(
  name: string,
  email: string,
  provider: AuthUser['authProvider'],
): AuthUser {
  const id = `auth_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  return {
    id,
    name: name.trim(),
    email: normalizeEmail(email),
    avatarInitial: avatarInitialFromName(name),
    authProvider: provider,
  };
}

export function mockSignUp(input: SignUpInput): SignUpResult {
  const fullName = input.fullName.trim();
  const email = input.email.trim();
  const password = input.password;
  const confirm = input.confirmPassword;

  if (!fullName) {
    return { ok: false, error: 'Please enter your full name.', field: 'fullName' };
  }
  if (!email) {
    return { ok: false, error: 'Please enter your email.', field: 'email' };
  }
  if (!email.includes('@')) {
    return { ok: false, error: 'Please enter a valid email address.', field: 'email' };
  }
  if (!password) {
    return { ok: false, error: 'Please enter a password.', field: 'password' };
  }
  if (password !== confirm) {
    return { ok: false, error: 'Passwords do not match.', field: 'confirmPassword' };
  }

  const key = normalizeEmail(email);
  if (mockAccounts.has(key)) {
    return { ok: false, error: 'An account with this email already exists.', field: 'email' };
  }

  // TODO: send password to backend over HTTPS only; never store plaintext in production clients.
  mockAccounts.set(key, { name: fullName, password });

  const user = makeAuthUser(fullName, email, 'email');
  return { ok: true, user };
}

export function mockLogIn(email: string, password: string): LoginResult {
  const e = email.trim();
  if (!e) {
    return { ok: false, error: 'Please enter your email.', field: 'email' };
  }
  if (!password) {
    return { ok: false, error: 'Please enter your password.', field: 'password' };
  }

  const key = normalizeEmail(e);
  const row = mockAccounts.get(key);
  if (!row || row.password !== password) {
    return { ok: false, error: 'Invalid email or password.', field: 'email' };
  }

  const user = makeAuthUser(row.name, e, 'email');
  return { ok: true, user };
}

/**
 * Mock Google sign-in. Real OAuth is described in docs/GOOGLE-INTEGRATION-PLAN.md (not enabled in this build).
 */
export async function mockGoogleSignIn(): Promise<AuthUser> {
  await new Promise((r) => setTimeout(r, 350));
  const name = 'Aurva Explorer';
  const email = `google.mock.${Date.now()}@aurva.local`;
  return makeAuthUser(name, email, 'google');
}
