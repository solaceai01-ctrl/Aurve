/**
 * Derive a human-readable label for a stored `dateKey` (YYYY-MM-DD).
 *
 * Recordings persist `dateKey` (stable) and historically also persisted
 * `dateLabel` (e.g. "Today"). The label decays: a recording saved on Monday
 * with `dateLabel: "Today"` keeps that label forever. Always derive the label
 * from `dateKey` at render time and treat `storedLabel` only as a fallback for
 * unparseable keys.
 */
export function formatDateLabel(dateKey: string | undefined, storedLabel?: string): string {
  if (!dateKey || typeof dateKey !== 'string') return storedLabel ?? '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!m) return storedLabel ?? dateKey;

  const [, yStr, moStr, dStr] = m;
  const target = new Date(Number(yStr), Number(moStr) - 1, Number(dStr));
  if (Number.isNaN(target.getTime())) return storedLabel ?? dateKey;

  const now = new Date();
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startOf(target) - startOf(now)) / (24 * 60 * 60 * 1000));

  if (diffDays === 0) return 'Today';
  if (diffDays === -1) return 'Yesterday';
  if (diffDays === 1) return 'Tomorrow';

  if (target.getFullYear() === now.getFullYear()) {
    return target.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
  return target.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}
