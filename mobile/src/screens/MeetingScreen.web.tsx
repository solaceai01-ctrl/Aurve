import { useRef, useState } from 'react';
import { Alert, ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import type { DrawerNavigationProp } from '@react-navigation/drawer';
import { AppScreen } from '../components/AppScreen';
import { ConfirmationCard } from '../components/ConfirmationCard';
import { TopBar } from '../components/TopBar';
import type { DrawerParamList } from '../navigation/types';
import { parseMeetingTranscriptJson } from '../services/meetingTranscriptParse';
import { saveMeetingWikiSnapshot } from '../services/wikiService';
import { pickWebTextFile } from '../services/webTranscriptFilePicker';
import { statusForMeetingStep, useMeetingStore } from '../stores/useMeetingStore';
import { useConfirmationQueueStore } from '../stores/useConfirmationQueueStore';
import { useRecordingsStore } from '../stores/useRecordingsStore';
import { useAppStore } from '../stores/useAppStore';
import { colors } from '../theme/colors';
import { confirmationSyncFootnote } from '../utils/confirmationHints';
import { startWebAudioRecording, type WebAudioRecordingHandle } from '../services/webMediaRecorder';
import { transcribeWebBase64 } from '../services/transcriptionService';
import {
  formatSourceRefs,
  meetingScreenStyles as styles,
} from './meetingScreenShared';

const WEB_SAMPLE_TRANSCRIPT_JSON = `[
  {
    "id": "web_seg1",
    "startTime": "00:00",
    "endTime": "00:12",
    "speakerId": "spk_you",
    "speakerLabel": "You",
    "text": "Web demo: quick status on the roadmap and blockers.",
    "confidence": 0.9
  },
  {
    "id": "web_seg2",
    "startTime": "00:12",
    "endTime": "00:28",
    "speakerId": "spk_a",
    "speakerLabel": "Speaker A",
    "text": "We should align owners and ship a beta next month.",
    "confidence": 0.85
  }
]`;

function downloadWebTextFile(filename: string, contents: string) {
  if (typeof document === 'undefined') return;
  const blob = new Blob([contents], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function MeetingScreen() {
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();
  const [savingWiki, setSavingWiki] = useState(false);
  const [browserRecBusy, setBrowserRecBusy] = useState(false);
  const [webRecording, setWebRecording] = useState(false);
  const webRecRef = useRef<WebAudioRecordingHandle | null>(null);

  const uiStep = useMeetingStore((s) => s.uiStep);
  const mockTranscript = useMeetingStore((s) => s.mockTranscript);
  const llmSynthesis = useMeetingStore((s) => s.llmSynthesis);
  const sessionId = useMeetingStore((s) => s.sessionId);
  const synthesize = useMeetingStore((s) => s.synthesize);
  const reset = useMeetingStore((s) => s.reset);
  const seedWebDemoMeeting = useMeetingStore((s) => s.seedWebDemoMeeting);
  const loadWebTranscriptFromSegments = useMeetingStore((s) => s.loadWebTranscriptFromSegments);
  const synthesisError = useMeetingStore((s) => s.synthesisError);

  const meetingQueuePrefix = sessionId ? `mq_${sessionId}_` : '';
  const meetingConfirmations = useConfirmationQueueStore((s) =>
    meetingQueuePrefix ? s.items.filter((c) => c.id.startsWith(meetingQueuePrefix)) : [],
  );
  const dismissQueue = useConfirmationQueueStore((s) => s.dismiss);
  const confirmQueue = useConfirmationQueueStore((s) => s.confirm);
  const googleAccessToken = useAppStore((s) => s.googleAccessToken);

  const status = statusForMeetingStep(uiStep);

  const toggleBrowserRecording = () => {
    void (async () => {
      const handle = webRecRef.current;
      if (handle) {
        setBrowserRecBusy(true);
        webRecRef.current = null;
        setWebRecording(false);
        try {
          const { base64, mimeType } = await handle.stop();
          const segments = await transcribeWebBase64(base64, mimeType);
          loadWebTranscriptFromSegments(segments);
        } catch (e) {
          Alert.alert('Recording', e instanceof Error ? e.message : 'Transcription failed.');
        } finally {
          setBrowserRecBusy(false);
        }
        return;
      }
      setBrowserRecBusy(true);
      try {
        const h = await startWebAudioRecording({ maxMs: 180_000 });
        webRecRef.current = h;
        setWebRecording(true);
      } catch (e) {
        Alert.alert('Microphone', e instanceof Error ? e.message : 'Could not start recording.');
      } finally {
        setBrowserRecBusy(false);
      }
    })();
  };

  const onReset = async () => {
    if (webRecRef.current) {
      try {
        const h = webRecRef.current;
        webRecRef.current = null;
        await h.stop();
      } catch {
        // ignore
      }
      setWebRecording(false);
    }
    await reset();
  };

  const onUploadTranscriptJson = async () => {
    let rawText: string | null;
    try {
      rawText = await pickWebTextFile('application/json,.json,text/plain');
    } catch (e) {
      Alert.alert('Could not read file', e instanceof Error ? e.message : 'Unknown error');
      return;
    }
    if (rawText == null) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText) as unknown;
    } catch {
      Alert.alert('Invalid JSON', 'The file could not be parsed as JSON.');
      return;
    }
    const result = parseMeetingTranscriptJson(parsed);
    if (!result.ok) {
      Alert.alert('Transcript format', result.error);
      return;
    }
    loadWebTranscriptFromSegments(result.segments);
  };

  const onDownloadSampleJson = () => {
    downloadWebTextFile('aurva-sample-transcript.json', WEB_SAMPLE_TRANSCRIPT_JSON);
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
        <Text style={styles.webNotice}>
          In the browser you can record with the microphone (WebM/Opus), transcribe via the Aurva API (Google
          Speech-to-Text on the server when configured), then synthesize. You can also load the sample, download
          starter JSON, or upload transcript JSON (array of segments with id, startTime, speakerLabel, and text).
        </Text>
        <Text style={styles.status}>Status: {status}</Text>
        {synthesisError ? <Text style={styles.error}>{synthesisError}</Text> : null}
        {uiStep === 'idle' ? (
          <View style={styles.row}>
            <Pressable
              style={[styles.primary, browserRecBusy && !webRecording && styles.primaryDisabled]}
              disabled={browserRecBusy && !webRecording}
              onPress={() => toggleBrowserRecording()}
            >
              <Text style={styles.primaryLabel}>{webRecording ? 'Stop & transcribe' : 'Record in browser'}</Text>
            </Pressable>
            <Pressable style={styles.primary} onPress={() => seedWebDemoMeeting()}>
              <Text style={styles.primaryLabel}>Load sample</Text>
            </Pressable>
            <Pressable style={styles.secondary} onPress={() => void onUploadTranscriptJson()}>
              <Text style={styles.secondaryLabel}>Upload JSON</Text>
            </Pressable>
            <Pressable style={styles.secondary} onPress={onDownloadSampleJson}>
              <Text style={styles.secondaryLabel}>Download sample JSON</Text>
            </Pressable>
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
                syncFootnote={confirmationSyncFootnote(c, googleAccessToken)}
                onConfirm={async () => {
                  try {
                    await confirmQueue(c.id);
                  } catch (e) {
                    Alert.alert('Wiki', e instanceof Error ? e.message : 'Could not apply.');
                  }
                }}
                onEdit={() =>
                  Alert.alert('Edit', 'Coming soon: adjust title, time, and details before confirming.')
                }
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
