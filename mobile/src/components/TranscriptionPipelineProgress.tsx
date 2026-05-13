import { StyleSheet, Text, View } from 'react-native';
import type { TranscriptionPipelineStage } from '../types';
import { colors } from '../theme/colors';

const STEPS: { key: TranscriptionPipelineStage; label: string }[] = [
  { key: 'audio_saved', label: 'Audio saved' },
  { key: 'voice_filtered', label: 'Voice filtered' },
  { key: 'speakers_separated', label: 'Speakers separated' },
  { key: 'transcript_ready', label: 'Transcript ready' },
];

const ORDER: Record<string, number> = {
  idle: -2,
  queued: -1,
  audio_saved: 0,
  voice_filtered: 1,
  speakers_separated: 2,
  transcript_ready: 3,
  // Past the last step — every row renders as done.
  completed: 4,
  failed: 100,
};

type Props = {
  stage: TranscriptionPipelineStage | 'idle' | 'queued' | 'failed' | 'completed';
  errorMessage?: string | null;
};

export function TranscriptionPipelineProgress({ stage, errorMessage }: Props) {
  const failed = stage === 'failed';
  const o = ORDER[stage] ?? -2;

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Transcription pipeline</Text>
      {STEPS.map((s, i) => {
        const done = !failed && o > i;
        const current = !failed && o === i;
        return (
          <View key={s.key} style={styles.row}>
            <Text style={[styles.dot, done && styles.dotDone, current && styles.dotCurrent]}>
              {done ? '✓' : current ? '…' : '○'}
            </Text>
            <Text style={[styles.label, done && styles.labelDone, current && styles.labelCurrent]}>{s.label}</Text>
          </View>
        );
      })}
      {stage === 'failed' && errorMessage ? <Text style={styles.err}>{errorMessage}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  title: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 22, textAlign: 'center', fontSize: 14, color: colors.textMuted },
  dotDone: { color: colors.success },
  dotCurrent: { color: colors.text, fontWeight: '700' },
  label: { fontSize: 14, color: colors.textMuted },
  labelDone: { color: colors.text, fontWeight: '500' },
  labelCurrent: { color: colors.text, fontWeight: '700' },
  err: { marginTop: 6, fontSize: 13, color: colors.danger },
});
