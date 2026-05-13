import type { PendingConfirmation } from '../types';
import { getExpoPublicApiBase } from '../config/publicEnv';
import { createGoogleCalendarEventViaAurva, createGoogleTaskViaAurva } from './googleWritesViaAurva';
import { useAppStore } from '../stores/useAppStore';
import { useLocalConfirmedActionsStore } from '../stores/useLocalConfirmedActionsStore';

// Strict RFC3339 date-time: YYYY-MM-DDTHH:MM:SS(.fraction)?(Z|±HH:MM).
// `Date.parse` accepts far more (bare years, RFC2822, locale strings), and
// passing those through would 400 on Google Calendar.
const RFC3339_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

function isPlausibleRfc3339(s: string | undefined): boolean {
  if (!s || typeof s !== 'string') return false;
  const t = s.trim();
  if (!RFC3339_RE.test(t)) return false;
  return !Number.isNaN(Date.parse(t));
}

/**
 * Applies task/calendar rows from a confirmation item (Google proxy when connected + RFC3339 for calendar).
 */
export async function applyTaskOrCalendarFromConfirmation(item: PendingConfirmation): Promise<void> {
  const apply = item.localApply;
  if (!apply) return;
  const token = useAppStore.getState().googleAccessToken;
  const base = getExpoPublicApiBase();

  if (apply.kind === 'task') {
    if (token && base) {
      await createGoogleTaskViaAurva(token, apply.title);
      return;
    }
    useLocalConfirmedActionsStore.getState().addTaskFromMeeting({
      title: apply.title,
      dueHint: apply.dueHint,
      priority: apply.priority,
    });
    return;
  }

  if (apply.kind === 'calendar') {
    const start = apply.startDateTime?.trim();
    const end = apply.endDateTime?.trim();
    if (token && base && isPlausibleRfc3339(start) && isPlausibleRfc3339(end)) {
      await createGoogleCalendarEventViaAurva(token, {
        summary: apply.title,
        startDateTime: start!,
        endDateTime: end!,
      });
      return;
    }
    useLocalConfirmedActionsStore.getState().addCalendarReminderFromMeeting({
      title: apply.title,
      startTimeLabel: apply.startTimeLabel,
      endTimeLabel: apply.endTimeLabel,
      startDateTime: apply.startDateTime,
      endDateTime: apply.endDateTime,
    });
  }
}
