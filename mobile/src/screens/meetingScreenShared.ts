import { StyleSheet } from 'react-native';
import { colors } from '../theme/colors';

export function formatElapsed(total: number) {
  const m = Math.floor(total / 60)
    .toString()
    .padStart(2, '0');
  const s = (total % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export function formatSourceRefs(refs: { segmentId: string; startTime?: string; speakerLabel?: string }[]): string {
  if (!refs.length) return '';
  return `Refs: ${refs
    .map((r) => [r.segmentId, r.startTime, r.speakerLabel].filter(Boolean).join(' '))
    .join(' · ')}`;
}

export const meetingScreenStyles = StyleSheet.create({
  body: { padding: 16, gap: 16, paddingBottom: 32 },
  error: { color: colors.danger, fontSize: 14, lineHeight: 20 },
  status: { fontSize: 13, color: colors.textSecondary },
  timer: { fontSize: 28, fontWeight: '600', color: colors.text },
  meta: { fontSize: 12, color: colors.textMuted },
  mono: { fontSize: 11, color: colors.textSecondary, fontFamily: 'monospace' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  primary: {
    backgroundColor: colors.text,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  primaryLabel: { color: colors.background, fontWeight: '600', fontSize: 14 },
  primaryDisabled: { opacity: 0.6 },
  secondary: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.text,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  secondaryLabel: { color: colors.text, fontWeight: '600', fontSize: 14 },
  danger: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.danger,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  dangerLabel: { color: colors.danger, fontWeight: '600', fontSize: 14 },
  hint: { fontSize: 14, color: colors.textMuted },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  savedBox: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
  },
  pipelineBox: { marginTop: 4 },
  block: { gap: 8 },
  subBlock: { marginBottom: 8, gap: 2 },
  refLine: { fontSize: 11, color: colors.textMuted, lineHeight: 16 },
  blockTitle: { marginTop: 8, fontSize: 13, fontWeight: '700', color: colors.text },
  segment: {
    borderLeftWidth: 2,
    borderLeftColor: colors.border,
    paddingLeft: 10,
    marginBottom: 8,
  },
  segmentMeta: { fontSize: 11, color: colors.textMuted, marginBottom: 4 },
  segmentText: { fontSize: 14, color: colors.text, lineHeight: 20 },
  p: { fontSize: 14, color: colors.text, lineHeight: 20 },
  bullet: { fontSize: 14, color: colors.text, lineHeight: 20 },
  reset: { marginTop: 12, alignSelf: 'flex-start' },
  resetLabel: { fontSize: 13, color: colors.textMuted, textDecorationLine: 'underline' },
  webNotice: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
    padding: 12,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
});
