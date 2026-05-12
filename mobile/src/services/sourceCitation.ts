import type { Recording } from '../types';

const MEETING_HINTS = /meeting|last meeting|professor|thesis|conversation|recording|history|yesterday|today|summarize/i;

/**
 * Lightweight source line for assistant replies when the user message looks history-related.
 */
export function buildHomeChatSourceCitation(userText: string, recordings: Recording[]): string | undefined {
  if (!MEETING_HINTS.test(userText)) return undefined;
  const withSummary = recordings.filter((r) => r.summary?.trim());
  if (!withSummary.length) return undefined;
  const sorted = [...withSummary].sort((a, b) => (a.dateKey < b.dateKey ? 1 : a.dateKey > b.dateKey ? -1 : 0));
  const top = sorted[0];
  return `Sources: local History — “${top.title}” (${top.dateLabel}).`;
}
