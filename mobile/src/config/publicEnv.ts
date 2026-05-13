import { Platform } from 'react-native';

/** Shared Expo public API origin (no secrets). */
export function getExpoPublicApiBase(): string | undefined {
  const raw = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (typeof raw !== 'string' || !raw.trim()) return undefined;
  return raw.trim().replace(/\/+$/, '');
}

function trimEnv(key: string): string | undefined {
  const v = process.env[key];
  if (typeof v !== 'string') return undefined;
  const t = v.trim();
  return t ? t : undefined;
}

/** OAuth client IDs for `expo-auth-session` Google provider (public identifiers only). */
export function getGoogleOAuthClientIds(): { web?: string; ios?: string; android?: string } {
  return {
    web: trimEnv('EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID'),
    ios: trimEnv('EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID'),
    android: trimEnv('EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID'),
  };
}

export function hasGoogleClientIdForCurrentPlatform(): boolean {
  const ids = getGoogleOAuthClientIds();
  if (Platform.OS === 'ios') return !!ids.ios;
  if (Platform.OS === 'android') return !!ids.android;
  return !!ids.web;
}
