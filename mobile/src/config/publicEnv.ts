/** Shared Expo public API origin (no secrets). */
export function getExpoPublicApiBase(): string | undefined {
  const raw = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (typeof raw !== 'string' || !raw.trim()) return undefined;
  return raw.trim().replace(/\/+$/, '');
}
