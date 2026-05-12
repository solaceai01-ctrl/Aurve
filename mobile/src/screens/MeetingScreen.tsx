import { useEffect, useRef, useState } from 'react';
import { Alert, ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import type { DrawerNavigationProp } from '@react-navigation/drawer';
import {
  RecordingPresets,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { AppScreen } from '../components/AppScreen';
import { ConfirmationCard } from '../components/ConfirmationCard';
import { TranscriptionPipelineProgress } from '../components/TranscriptionPipelineProgress';
import { TopBar } from '../components/TopBar';
import type { DrawerParamList } from '../navigation/types';
import {
  copyRecordingToDocuments,
  deleteFileUri,
  enableRecordingAudioMode,
  ensureMicPermission,
  isNativeRecordingSupported,
  pathForMeetingRecording,
} from '../services/audioService';
import { saveMeetingWikiSnapshot } from '../services/wikiService';
import { statusForMeetingStep, useMeetingStore } from '../stores/useMeetingStore';
import { useConfirmationQueueStore } from '../stores/useConfirmationQueueStore';
import { useRecordingsStore } from '../stores/useRecordingsStore';
import { colors } from '../theme/colors';

function formatElapsed(total: number) {
  const m = Math.floor(total / 60)
    .toString()
    .padStart(2, '0');
  const s = (total % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function formatSourceRefs(refs: { segmentId: string; startTime?: string; speakerLabel?: string }[]): string {
  if (!refs.length) return '';
  return `Refs: ${refs
    .map((r) => [r.segmentId, r.startTime, r.speakerLabel].filter(Boolean).join(' '))
    .join(' · ')}`;
}

export function MeetingScreen() {
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recState = useAudioRecorderState(recorder);
  const sessionIdRef = useRef<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [savingWiki, setSavingWiki] = useState(false);

  const uiStep = useMeetingStore((s) => s.uiStep);
  const elapsed = useMeetingStore((s) => s.elapsedSeconds);
  const beginMeetingSession = useMeetingStore((s) => s.beginMeetingSession);
  const pause = useMeetingStore((s) => s.pause);
  const resume = useMeetingStore((s) => s.resume);
  const completeMeetingStop = useMeetingStore((s) => s.completeMeetingStop);
  const transcribe = useMeetingStore((s) => s.transcribe);
  const synthesize = useMeetingStore((s) => s.synthesize);
  const reset = useMeetingStore((s) => s.reset);
  const mockTranscript = useMeetingStore((s) => s.mockTranscript);
  const llmSynthesis = useMeetingStore((s) => s.llmSynthesis);
  const sessionId = useMeetingStore((s) => s.sessionId);
  const savedMeetingUri = useMeetingStore((s) => s.savedMeetingUri);
  const savedMeetingDurationSec = useMeetingStore((s) => s.savedMeetingDurationSec);
  const transcriptionStage = useMeetingStore((s) => s.transcriptionStage);
  const transcriptionError = useMeetingStore((s) => s.transcriptionError);

  const meetingQueuePrefix = sessionId ? `mq_${sessionId}_` : '';
  const meetingConfirmations = useConfirmationQueueStore((s) =>
    meetingQueuePrefix ? s.items.filter((c) => c.id.startsWith(meetingQueuePrefix)) : [],
  );
  const dismissQueue = useConfirmationQueueStore((s) => s.dismiss);
  const confirmQueue = useConfirmationQueueStore((s) => s.confirm);

  useEffect(() => {
    if (uiStep !== 'recording') return;
    const id = setInterval(() => {
      useMeetingStore.setState((s) => ({ elapsedSeconds: s.elapsedSeconds + 1 }));
    }, 1000);
    return () => clearInterval(id);
  }, [uiStep]);

  const status = statusForMeetingStep(uiStep);

  const onStart = async () => {
    setMicError(null);
    if (!isNativeRecordingSupported()) {
      Alert.alert('Recording', 'Meeting recording needs a device build (iOS or Android).');
      return;
    }
    const perm = await ensureMicPermission();
    if (!perm.ok) {
      setMicError(perm.message);
      Alert.alert('Microphone', perm.message);
      return;
    }
    try {
      await enableRecordingAudioMode();
      const sid = beginMeetingSession();
      sessionIdRef.current = sid;
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Could not start recording.';
      setMicError(msg);
      Alert.alert('Recording', msg);
      useMeetingStore.setState({
        uiStep: 'idle',
        elapsedSeconds: 0,
        sessionId: null,
      });
    }
  };

  const onPause = () => {
    if (uiStep === 'recording') {
      recorder.pause();
      pause();
    }
  };

  const onResume = () => {
    if (uiStep === 'paused') {
      recorder.record();
      resume();
    }
  };

  const onStop = async () => {
    if (uiStep !== 'recording' && uiStep !== 'paused') return;
    setMicError(null);
    try {
      const durationMs = recState.durationMillis ?? 0;
      let durationSec = Math.max(0, Math.round(durationMs / 1000));
      if (durationSec < 1 && elapsed > 0) {
        durationSec = elapsed;
      }
      await recorder.stop();
      const tempUri = recorder.uri;
      const sid = sessionIdRef.current;
      let savedUri = '';
      if (tempUri && sid) {
        const dest = pathForMeetingRecording(sid);
        if (dest) {
          await copyRecordingToDocuments(tempUri, dest);
          savedUri = dest;
        }
        await deleteFileUri(tempUri);
      }
      completeMeetingStop(savedUri, durationSec);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Could not save recording.';
      setMicError(msg);
      Alert.alert('Recording', msg);
      completeMeetingStop('', 0);
    }
  };

  const onReset = async () => {
    try {
      if (recState.isRecording || uiStep === 'paused') {
        await recorder.stop();
      }
    } catch {
      // ignore
    }
    await reset();
    sessionIdRef.current = null;
    setMicError(null);
  };

  const onSaveMeetingWiki = async () => {
    if (!sessionId || !llmSynthesis) return;
    setSavingWiki(true);
    try {
      const res = await saveMeetingWikiSnapshot({
        sessionId,
        segments: mockTranscript,
        synthesis: llmSynthesis,
      });
      useRecordingsStore.getState().patchRecording(sessionId, { processingStatus: 'saved_to_memory' });
      Alert.alert('Local wiki', res.message);
    } catch (e) {
      Alert.alert('Local wiki', e instanceof Error ? e.message : 'Save failed.');
    } finally {
      setSavingWiki(false);
    }
  };

  return (
    <AppScreen>
      <TopBar
        title="Meeting mode"
        subtitle="No live transcript by default"
        onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
      />
      <ScrollView contentContainerStyle={styles.body}>
        {micError ? <Text style={styles.error}>{micError}</Text> : null}
        {uiStep === 'stopped' && transcriptionStage === 'failed' && transcriptionError ? (
          <Text style={styles.error}>{transcriptionError}</Text>
        ) : null}
        <Text style={styles.status}>Status: {status}</Text>
        {(uiStep === 'recording' || uiStep === 'paused') && (
          <Text style={styles.timer}>{formatElapsed(elapsed)}</Text>
        )}
        {(uiStep === 'recording' || uiStep === 'paused') && isNativeRecordingSupported() ? (
          <Text style={styles.meta}>
            Recorder: {recState.isRecording ? 'active' : 'paused'} ·{' '}
            {Math.round((recState.durationMillis ?? 0) / 1000)}s captured
          </Text>
        ) : null}
        <View style={styles.row}>
          {uiStep === 'idle' ? (
            <Pressable style={styles.primary} onPress={() => void onStart()}>
              <Text style={styles.primaryLabel}>Record meeting</Text>
            </Pressable>
          ) : null}
          {uiStep === 'recording' ? (
            <Pressable style={styles.secondary} onPress={onPause}>
              <Text style={styles.secondaryLabel}>Pause</Text>
            </Pressable>
          ) : null}
          {uiStep === 'paused' ? (
            <Pressable style={styles.secondary} onPress={onResume}>
              <Text style={styles.secondaryLabel}>Resume</Text>
            </Pressable>
          ) : null}
          {uiStep === 'recording' || uiStep === 'paused' ? (
            <Pressable style={styles.danger} onPress={() => void onStop()}>
              <Text style={styles.dangerLabel}>Stop</Text>
            </Pressable>
          ) : null}
        </View>
        {uiStep === 'stopped' ? (
          <View style={styles.savedBox}>
            <Text style={styles.blockTitle}>Saved locally</Text>
            <Text style={styles.mono} numberOfLines={3}>
              {savedMeetingUri || 'No file URI (recording may be empty).'}
            </Text>
            <Text style={styles.meta}>Duration (approx.): {savedMeetingDurationSec}s</Text>
            <Pressable style={[styles.primary, { marginTop: 12 }]} onPress={() => void transcribe()}>
              <Text style={styles.primaryLabel}>Transcribe meeting</Text>
            </Pressable>
          </View>
        ) : null}
        {uiStep === 'transcribing' ? (
          <View style={styles.pipelineBox}>
            <TranscriptionPipelineProgress stage={transcriptionStage} errorMessage={transcriptionError} />
          </View>
        ) : null}
        {mockTranscript.length > 0 && uiStep !== 'idle' ? (
          <View style={styles.block}>
            <Text style={styles.blockTitle}>Timestamped transcript</Text>
            {mockTranscript.map((t) => (
              <View key={t.id} style={styles.segment}>
                <Text style={styles.segmentMeta}>
                  {t.startTime}
                  {t.endTime ? `–${t.endTime}` : ''} · {t.speakerLabel}
                  {typeof t.confidence === 'number' ? ` · conf ${(t.confidence * 100).toFixed(0)}%` : ''}
                </Text>
                <Text style={styles.segmentText}>{t.text}</Text>
              </View>
            ))}
            {uiStep === 'transcribed' ? (
              <Pressable style={styles.primary} onPress={() => void synthesize()}>
                <Text style={styles.primaryLabel}>Synthesize with LLM</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
        {uiStep === 'synthesizing' ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={colors.text} />
            <Text style={styles.hint}>Synthesizing structured JSON…</Text>
          </View>
        ) : null}
        {llmSynthesis ? (
          <View style={styles.block}>
            <Text style={styles.blockTitle}>LLM synthesis</Text>
            <Text style={styles.blockTitle}>Summary</Text>
            <Text style={styles.p}>{llmSynthesis.summary}</Text>
            <Text style={styles.blockTitle}>Bullet points</Text>
            {llmSynthesis.bulletPoints.map((b) => (
              <Text key={b} style={styles.bullet}>
                • {b}
              </Text>
            ))}
            <Text style={styles.blockTitle}>Decisions</Text>
            {llmSynthesis.decisions.map((d) => (
              <Text key={d} style={styles.bullet}>
                • {d}
              </Text>
            ))}
            <Text style={styles.blockTitle}>Action items</Text>
            {llmSynthesis.actionItems.map((t) => (
              <View key={t.id} style={styles.subBlock}>
                <Text style={styles.p}>
                  {t.title}
                  {t.dueHint ? ` · ${t.dueHint}` : ''}
                  {t.priority ? ` · ${t.priority}` : ''}
                </Text>
                <Text style={styles.refLine}>{formatSourceRefs(t.sourceRefs)}</Text>
              </View>
            ))}
            <Text style={styles.blockTitle}>Suggested calendar</Text>
            {llmSynthesis.calendarEvents.map((ev) => (
              <View key={ev.id} style={styles.subBlock}>
                <Text style={styles.p}>{ev.title}</Text>
                <Text style={styles.meta}>
                  {[ev.startTimeLabel, ev.endTimeLabel].filter(Boolean).join(' → ')}
                </Text>
                {ev.notes ? <Text style={styles.p}>{ev.notes}</Text> : null}
                <Text style={styles.refLine}>{formatSourceRefs(ev.sourceRefs)}</Text>
              </View>
            ))}
            <Text style={styles.blockTitle}>People mentioned</Text>
            {llmSynthesis.peopleMentioned.map((p, i) => (
              <View key={`${p.name}_${i}`} style={styles.subBlock}>
                <Text style={styles.p}>
                  {p.name}
                  {p.roleHint ? ` · ${p.roleHint}` : ''}
                </Text>
                <Text style={styles.refLine}>{formatSourceRefs(p.sourceRefs)}</Text>
              </View>
            ))}
            <Text style={styles.blockTitle}>Unidentified speakers</Text>
            {llmSynthesis.unidentifiedSpeakers.map((u, i) => (
              <View key={`${u.label}_${i}`} style={styles.subBlock}>
                <Text style={styles.p}>{u.label}</Text>
                {u.reason ? <Text style={styles.meta}>{u.reason}</Text> : null}
                <Text style={styles.refLine}>{formatSourceRefs(u.sourceRefs)}</Text>
              </View>
            ))}
            <Text style={styles.blockTitle}>Project / topic tags</Text>
            <Text style={styles.p}>{llmSynthesis.projectTags.join(' · ')}</Text>
            <Text style={styles.blockTitle}>Suggested wiki / memory updates</Text>
            {llmSynthesis.suggestedWikiUpdates.map((w) => (
              <View key={w.id} style={styles.subBlock}>
                <Text style={styles.p}>{w.title}</Text>
                <Text style={styles.meta}>{w.body}</Text>
                <Text style={styles.refLine}>{formatSourceRefs(w.sourceRefs)}</Text>
              </View>
            ))}
          </View>
        ) : null}
        {uiStep === 'synthesized' && llmSynthesis && sessionId ? (
          <Pressable
            style={[styles.primary, savingWiki && styles.primaryDisabled]}
            disabled={savingWiki}
            onPress={() => void onSaveMeetingWiki()}
          >
            <Text style={styles.primaryLabel}>
              {savingWiki ? 'Saving to wiki…' : 'Save meeting to local wiki'}
            </Text>
          </Pressable>
        ) : null}
        {meetingConfirmations.length > 0 ? (
          <View style={styles.block}>
            <Text style={styles.blockTitle}>Pending confirmations</Text>
            <Text style={styles.meta}>
              Nothing is written to calendar, tasks, or memory until you confirm.
            </Text>
            {meetingConfirmations.map((c) => (
              <ConfirmationCard
                key={c.id}
                item={c}
                onConfirm={async () => {
                  try {
                    await confirmQueue(c.id);
                  } catch (e) {
                    Alert.alert('Wiki', e instanceof Error ? e.message : 'Could not apply.');
                  }
                }}
                onEdit={() => {}}
                onIgnore={() => dismissQueue(c.id)}
              />
            ))}
          </View>
        ) : null}
        {uiStep !== 'idle' ? (
          <Pressable onPress={() => void onReset()} style={styles.reset}>
            <Text style={styles.resetLabel}>Reset flow</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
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
});
