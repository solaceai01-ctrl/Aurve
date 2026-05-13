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
