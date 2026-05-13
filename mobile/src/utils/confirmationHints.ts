import type { PendingConfirmation } from '../types';

/** When absent, calendar/task confirms apply locally only (see `useLocalConfirmedActionsStore`). */
export function confirmationSyncFootnote(
  item: PendingConfirmation,
  googleAccessToken: string | null,
): string | undefined {
  if (item.kind !== 'calendar' && item.kind !== 'task') return undefined;
  if (googleAccessToken) return undefined;
  return 'Google is not connected — Confirm saves a local copy in Tasks or Reminders. Cloud sync will be available when Google OAuth is enabled.';
}
