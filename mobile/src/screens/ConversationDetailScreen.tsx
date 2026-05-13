import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppScreen } from '../components/AppScreen';
import { AurvaToggle } from '../components/AurvaToggle';
import { TopBar } from '../components/TopBar';
import type { RootStackParamList } from '../navigation/types';
import { deleteFileUri } from '../services/audioService';
import { useRecordingsStore } from '../stores/useRecordingsStore';
import { formatDateLabel } from '../utils/dateLabel';
import { colors } from '../theme/colors';

export function ConversationDetailScreen() {
  const route = useRoute();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { recordingId } = route.params as { recordingId: string };
  const rec = useRecordingsStore((s) => s.recordings.find((r) => r.id === recordingId));
  const patchRecording = useRecordingsStore((s) => s.patchRecording);
  const renameSpeakerLabel = useRecordingsStore((s) => s.renameSpeakerLabel);

  const [renameSpeakerId, setRenameSpeakerId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');

  if (!rec) {
    return (
      <AppScreen>
        <TopBar title="Conversation" onBackPress={() => navigation.goBack()} />
        <View style={styles.center}>
          <Text style={styles.muted}>Recording not found.</Text>
        </View>
      </AppScreen>
    );
  }

  const applyRename = () => {
    if (!renameSpeakerId || !renameText.trim()) return;
    renameSpeakerLabel(recordingId, renameSpeakerId, renameText.trim());
    setRenameSpeakerId(null);
    setRenameText('');
  };

  return (
    <AppScreen>
      <TopBar
        title={rec.title}
        subtitle={formatDateLabel(rec.dateKey, rec.dateLabel)}
        onBackPress={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.body}>
        {rec.memoryMarkedWrongAt ? (
          <Text style={styles.warnBanner}>Marked incorrect on {rec.memoryMarkedWrongAt.slice(0, 10)}</Text>
        ) : null}
        {rec.isPrivate ? <Text style={styles.privateBanner}>Private</Text> : null}
        {rec.transcriptRemoved ? (
          <Text style={styles.mutedBanner}>Transcript removed — summary kept.</Text>
        ) : null}
        <View style={styles.player}>
          <Pressable
            style={[styles.playerBtn, !rec.audioUri && styles.playerBtnDisabled]}
            disabled
            accessibilityState={{ disabled: true }}
          >
            <Text style={[styles.playerLabel, !rec.audioUri && styles.playerDisabled]}>
              {rec.audioUri ? 'Play (coming soon)' : 'Audio deleted'}
            </Text>
          </Pressable>
          <Text style={styles.meta}>
            {rec.startTime} · {Math.round(rec.durationSeconds / 60)} min
          </Text>
        </View>
        <View style={styles.rowBetween}>
          <Text style={styles.rowLabel}>Private</Text>
          <AurvaToggle
            value={Boolean(rec.isPrivate)}
            onValueChange={(v) => patchRecording(recordingId, { isPrivate: v })}
          />
        </View>
        {rec.summary ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Summary</Text>
            <Text style={styles.p}>{rec.summary}</Text>
          </View>
        ) : null}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Transcript</Text>
          {rec.transcript?.length ? (
            rec.transcript.map((t) => (
              <Pressable
                key={t.id}
                onPress={() => {
                  setRenameSpeakerId(t.speakerId);
                  setRenameText(t.speakerLabel);
                }}
                style={styles.segment}
              >
                <Text style={styles.segmentMeta}>
                  {t.startTime} · {t.speakerLabel} · tap to rename speaker
                </Text>
                <Text style={styles.segmentText}>{t.text}</Text>
              </Pressable>
            ))
          ) : (
            <Text style={styles.muted}>
              {rec.transcriptRemoved ? 'Transcript was removed.' : 'No transcript for this recording.'}
            </Text>
          )}
        </View>
        {renameSpeakerId ? (
          <View style={styles.renameBox}>
            <Text style={styles.sectionTitle}>Rename speaker</Text>
            <TextInput
              style={styles.input}
              value={renameText}
              onChangeText={setRenameText}
              placeholder="Speaker label"
            />
            <View style={styles.renameActions}>
              <Pressable onPress={() => setRenameSpeakerId(null)} style={styles.secondary}>
                <Text style={styles.secondaryLabel}>Cancel</Text>
              </Pressable>
              <Pressable onPress={applyRename} style={styles.primarySm}>
                <Text style={styles.primarySmLabel}>Save</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
        {rec.notes ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <Text style={styles.p}>{rec.notes}</Text>
          </View>
        ) : null}
        <Text style={styles.sectionTitle}>Privacy actions</Text>
        <Pressable
          style={styles.dangerOutline}
          onPress={() =>
            Alert.alert(
              'Delete audio only?',
              'The transcript and summary stay on this device.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete audio',
                  style: 'destructive',
                  onPress: () => {
                    void (async () => {
                      if (rec.audioUri) await deleteFileUri(rec.audioUri);
                      patchRecording(recordingId, { audioUri: undefined });
                    })();
                  },
                },
              ],
            )
          }
        >
          <Text style={styles.dangerOutlineLabel}>Delete audio (keep transcript)</Text>
        </Pressable>
        <Pressable
          style={styles.dangerOutline}
          onPress={() =>
            Alert.alert(
              'Delete transcript?',
              'The summary and notes stay; timestamps and speaker lines are removed.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Remove transcript',
                  style: 'destructive',
                  onPress: () =>
                    patchRecording(recordingId, { transcript: undefined, transcriptRemoved: true }),
                },
              ],
            )
          }
        >
          <Text style={styles.dangerOutlineLabel}>Delete transcript (keep summary)</Text>
        </Pressable>
        <Pressable
          style={styles.dangerOutline}
          onPress={() =>
            patchRecording(recordingId, { memoryMarkedWrongAt: new Date().toISOString() })
          }
        >
          <Text style={styles.dangerOutlineLabel}>Mark memory as wrong</Text>
        </Pressable>
        <View style={styles.actions}>
          <SecondaryAction
            label="Save to Docs"
            onPress={() =>
              Alert.alert('Coming soon', 'Save to Google Docs will be available once Workspace writes are enabled in Settings.')
            }
          />
          <SecondaryAction
            label="Add tasks"
            onPress={() =>
              Alert.alert('Coming soon', 'Pull tasks from this conversation will be available after meeting synthesis is wired to the backend.')
            }
          />
          <SecondaryAction
            label="Export PDF"
            onPress={() => Alert.alert('Coming soon', 'PDF export is on the roadmap.')}
          />
        </View>
      </ScrollView>
    </AppScreen>
  );
}

function SecondaryAction({ label, onPress }: { label: string; onPress: () => void }) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[styles.secondaryFull, pressed && { opacity: 0.7 }]}
    >
      <Text style={styles.secondaryLabelFull}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  body: { padding: 16, paddingBottom: 32, gap: 16 },
  warnBanner: {
    backgroundColor: colors.surface,
    padding: 10,
    borderRadius: 8,
    fontSize: 13,
    color: colors.danger,
    fontWeight: '600',
  },
  privateBanner: {
    alignSelf: 'flex-start',
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  mutedBanner: { fontSize: 13, color: colors.textMuted },
  player: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    gap: 8,
  },
  playerBtn: {
    alignSelf: 'flex-start',
    backgroundColor: colors.text,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  playerBtnDisabled: { opacity: 0.55 },
  playerLabel: { color: colors.background, fontWeight: '600', fontSize: 13 },
  playerDisabled: { opacity: 0.45 },
  meta: { fontSize: 12, color: colors.textMuted },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  rowLabel: { fontSize: 14, fontWeight: '500', color: colors.text },
  section: { gap: 8 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: colors.text },
  p: { fontSize: 14, color: colors.text, lineHeight: 20 },
  segment: {
    borderLeftWidth: 2,
    borderLeftColor: colors.border,
    paddingLeft: 10,
    marginBottom: 8,
  },
  segmentMeta: { fontSize: 11, color: colors.textMuted, marginBottom: 4 },
  segmentText: { fontSize: 14, color: colors.text, lineHeight: 20 },
  muted: { fontSize: 14, color: colors.textMuted },
  renameBox: { gap: 8, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, borderRadius: 12, padding: 12 },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
  },
  renameActions: { flexDirection: 'row', gap: 10 },
  secondary: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  secondaryLabel: { fontWeight: '600', color: colors.text },
  primarySm: {
    flex: 1,
    backgroundColor: colors.text,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  primarySmLabel: { fontWeight: '600', color: colors.background },
  dangerOutline: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.danger,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  dangerOutlineLabel: { color: colors.danger, fontWeight: '600', fontSize: 14, textAlign: 'center' },
  actions: { gap: 10 },
  secondaryFull: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.text,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  secondaryLabelFull: { fontSize: 14, fontWeight: '600', color: colors.text, textAlign: 'center' },
});
