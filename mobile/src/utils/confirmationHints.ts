import type { PendingConfirmation } from '../types';

/** Explains local vs Google-backed applies for calendar/task confirmations. */
export function confirmationSyncFootnote(
  item: PendingConfirmation,
  googleAccessToken: string | null,
): string | undefined {
  if (item.kind !== 'calendar' && item.kind !== 'task') return undefined;
  if (!googleAccessToken) {
    return 'Google is not connected — Confirm saves a local copy. Connect Google (OAuth) to create tasks in Google Tasks when you confirm.';
  }
  if (item.kind === 'task') {
    return undefined;
  }
  const cal = item.localApply?.kind === 'calendar' ? item.localApply : null;
  const hasRfc = Boolean(cal?.startDateTime?.trim() && cal?.endDateTime?.trim());
  if (hasRfc) {
    return 'Google Calendar: Confirm creates an event on your primary calendar when times are valid RFC3339 from synthesis.';
  }
  return 'Google is connected, but this row has no RFC3339 start/end yet — Confirm saves locally. Re-run synthesis with the server API for structured times.';
}
