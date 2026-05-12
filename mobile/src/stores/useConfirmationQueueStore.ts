import { create } from 'zustand';
import type { PendingConfirmation } from '../types';
import { applyWikiMemoryProposal } from '../services/wikiService';
import { useLocalConfirmedActionsStore } from './useLocalConfirmedActionsStore';

interface ConfirmationQueueState {
  items: PendingConfirmation[];
  enqueueMany: (next: PendingConfirmation[]) => void;
  dismiss: (id: string) => void;
  confirm: (id: string) => Promise<void>;
  /** Remove items created for a meeting session (id prefix from {@link routeLlmSynthesisToConfirmations}). */
  clearMeetingSession: (sessionId: string) => void;
}

export const useConfirmationQueueStore = create<ConfirmationQueueState>((set, get) => ({
  items: [],
  enqueueMany: (next) =>
    set((s) => {
      const existing = new Set(s.items.map((i) => i.id));
      const merged = [...s.items];
      for (const c of next) {
        if (!existing.has(c.id)) {
          merged.push(c);
          existing.add(c.id);
        }
      }
      return { items: merged };
    }),
  dismiss: (id) => set({ items: get().items.filter((c) => c.id !== id) }),
  confirm: async (id) => {
    const item = get().items.find((c) => c.id === id);
    if (!item) return;
    if (item.kind === 'memory' && item.memoryWikiProposal) {
      const res = await applyWikiMemoryProposal({ proposal: item.memoryWikiProposal });
      if (!res.applied) {
        throw new Error(res.message);
      }
    } else if (item.localApply?.kind === 'task') {
      useLocalConfirmedActionsStore.getState().addTaskFromMeeting({
        title: item.localApply.title,
        dueHint: item.localApply.dueHint,
        priority: item.localApply.priority,
      });
    } else if (item.localApply?.kind === 'calendar') {
      useLocalConfirmedActionsStore.getState().addCalendarReminderFromMeeting({
        title: item.localApply.title,
        startTimeLabel: item.localApply.startTimeLabel,
        endTimeLabel: item.localApply.endTimeLabel,
      });
    }
    set({ items: get().items.filter((c) => c.id !== id) });
  },
  clearMeetingSession: (sessionId) => {
    const prefix = `mq_${sessionId}_`;
    set({ items: get().items.filter((c) => !c.id.startsWith(prefix)) });
  },
}));
