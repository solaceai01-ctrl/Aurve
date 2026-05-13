import { create } from 'zustand';
import type { ReminderMock, TaskMock } from '../types';

/**
 * Tasks and calendar-shaped reminders confirmed from the meeting synthesis queue
 * (local only until Google or backend sync exists).
 */
interface LocalConfirmedActionsState {
  tasks: TaskMock[];
  calendarReminders: ReminderMock[];
  addTaskFromMeeting: (input: { title: string; dueHint?: string; priority?: string }) => void;
  addCalendarReminderFromMeeting: (input: {
    title: string;
    startTimeLabel?: string;
    endTimeLabel?: string;
    startDateTime?: string;
    endDateTime?: string;
  }) => void;
  reset: () => void;
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export const useLocalConfirmedActionsStore = create<LocalConfirmedActionsState>((set, get) => ({
  tasks: [],
  calendarReminders: [],
  addTaskFromMeeting: ({ title, dueHint, priority }) => {
    const row: TaskMock = {
      id: makeId('mtask'),
      title: title.trim() || 'Task',
      dueLabel: dueHint?.trim() || 'Unscheduled',
      done: false,
      source: `Meeting · ${priority ?? 'medium'} priority`,
    };
    set({ tasks: [...get().tasks, row] });
  },
  addCalendarReminderFromMeeting: ({ title, startTimeLabel, endTimeLabel, startDateTime, endDateTime }) => {
    const bits = [startTimeLabel, endTimeLabel].filter(Boolean);
    let timeLabel = bits.length ? bits.join(' – ') : 'Time TBD';
    if (startDateTime?.trim()) {
      // Keep the full RFC3339 string so the timezone offset (Z or ±HH:MM)
      // remains visible. Truncating at 19 chars dropped the offset and showed
      // local-looking times that were actually in another timezone.
      const startFull = startDateTime.trim();
      const endFull = endDateTime?.trim() ? endDateTime.trim() : null;
      const isoBits = endFull ? `${startFull} → ${endFull}` : startFull;
      timeLabel = bits.length ? `${isoBits} (${bits.join(' – ')})` : isoBits;
    }
    const row: ReminderMock = {
      id: makeId('mcal'),
      title: title.trim() || 'Event',
      timeLabel,
      enabled: true,
    };
    set({ calendarReminders: [...get().calendarReminders, row] });
  },
  reset: () => set({ tasks: [], calendarReminders: [] }),
}));
