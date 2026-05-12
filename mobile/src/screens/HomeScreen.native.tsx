import { useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import type { DrawerNavigationProp } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import {
  RecordingPresets,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { AppScreen } from '../components/AppScreen';
import { ChatBubble } from '../components/ChatBubble';
import { ConfirmationCard } from '../components/ConfirmationCard';
import { TopBar } from '../components/TopBar';
import { AurvaToggle } from '../components/AurvaToggle';
import { WaveformMock } from '../components/WaveformMock';
import type { DrawerParamList } from '../navigation/types';
import {
  copyRecordingToDocuments,
  deleteFileUri,
  enableRecordingAudioMode,
  ensureMicPermission,
  isNativeRecordingSupported,
  pathForHomePendingClip,
} from '../services/audioService';
import { useAppStore } from '../stores/useAppStore';
import { useConfirmationQueueStore } from '../stores/useConfirmationQueueStore';
import { confirmationSyncFootnote } from '../utils/confirmationHints';
import { colors } from '../theme/colors';
import type { ChatMessage } from '../types';

export function HomeScreen() {
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recState = useAudioRecorderState(recorder);
  const clipIdRef = useRef<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);

  const messages = useAppStore((s) => s.messages);
  const inputText = useAppStore((s) => s.inputText);
  const setInputText = useAppStore((s) => s.setInputText);
  const micPhase = useAppStore((s) => s.micPhase);
  const setMicPhase = useAppStore((s) => s.setMicPhase);
  const sendMessage = useAppStore((s) => s.sendMessage);
  const applyMockTranscription = useAppStore((s) => s.applyMockTranscription);
  const setPendingVoiceClipUri = useAppStore((s) => s.setPendingVoiceClipUri);
  const isSending = useAppStore((s) => s.isSending);
  const confirmations = useAppStore((s) => s.confirmations);
  const dismissConfirmation = useAppStore((s) => s.dismissConfirmation);
  const confirmAction = useAppStore((s) => s.confirmAction);
  const googleAccessToken = useAppStore((s) => s.googleAccessToken);
  const queueItems = useConfirmationQueueStore((s) => s.items);
  const dismissQueue = useConfirmationQueueStore((s) => s.dismiss);
  const confirmQueue = useConfirmationQueueStore((s) => s.confirm);
  const doNotSaveNext = useAppStore((s) => s.doNotSaveNextHomeMessage);
  const setDoNotSaveNext = useAppStore((s) => s.setDoNotSaveNextHomeMessage);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const mergedConfirmations = useMemo(() => {
    const qids = new Set(queueItems.map((q) => q.id));
    return [...queueItems, ...confirmations.filter((c) => !qids.has(c.id))];
  }, [queueItems, confirmations]);

  const queueIdSet = useMemo(() => new Set(queueItems.map((q) => q.id)), [queueItems]);

  const quick = [
    { label: 'Today', text: 'What should I focus on today?' },
    { label: 'Task', text: 'Turn my latest note into tasks.' },
    { label: 'Notes', text: 'Capture a short note about my afternoon.' },
    { label: 'Meeting', text: 'Open meeting mode checklist.' },
  ];

  const onMicPress = async () => {
    setMicError(null);
    if (!isNativeRecordingSupported()) {
      Alert.alert(
        'Voice input',
        Platform.OS === 'web'
          ? 'Recording in the browser is not supported yet. You can still type a message.'
          : 'Recording requires iOS or Android.',
      );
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
      clipIdRef.current = `h_${Date.now()}`;
      await recorder.prepareToRecordAsync();
      recorder.record();
      setMicPhase('listening');
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Could not start recording.';
      setMicError(msg);
      Alert.alert('Recording', msg);
    }
  };

  const onCancelVoice = async () => {
    setMicError(null);
    if (micPhase === 'listening') {
      try {
        await recorder.stop();
        await deleteFileUri(recorder.uri);
      } catch {
        // ignore
      }
    }
    clipIdRef.current = null;
    setMicPhase('idle');
  };

  const onAcceptVoice = async () => {
    setMicError(null);
    if (!isNativeRecordingSupported()) {
      await applyMockTranscription();
      return;
    }
    try {
      const durationMs = recState.durationMillis ?? 0;
      await recorder.stop();
      const tempUri = recorder.uri;
      const clipId = clipIdRef.current ?? `${Date.now()}`;
      clipIdRef.current = null;
      if (tempUri) {
        const dest = pathForHomePendingClip(clipId);
        if (dest) {
          await copyRecordingToDocuments(tempUri, dest);
          setPendingVoiceClipUri(dest);
        } else {
          setPendingVoiceClipUri(null);
        }
        await deleteFileUri(tempUri);
      } else {
        setPendingVoiceClipUri(null);
      }
      await applyMockTranscription();
      if (durationMs < 500 && !inputText) {
        // very short — mock STT still filled text; optional hint
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Could not save clip.';
      setMicError(msg);
      Alert.alert('Recording', msg);
      setMicPhase('idle');
    }
  };

  return (
    <AppScreen>
      <TopBar title="Home" subtitle="Chat" onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())} />
      {micError ? (
        <Text style={styles.bannerErr} numberOfLines={2}>
          {micError}
        </Text>
      ) : null}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyChat}>No messages yet. Ask Aurva anything or use a quick prompt below.</Text>
        }
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        ListHeaderComponent={
          mergedConfirmations.length ? (
            <View style={styles.queue}>
              <Text style={styles.queueTitle}>Confirmation queue</Text>
              {mergedConfirmations.map((c) => (
                <ConfirmationCard
                  key={c.id}
                  item={c}
                  syncFootnote={confirmationSyncFootnote(c, googleAccessToken)}
                  onConfirm={async () => {
                    try {
                      if (queueIdSet.has(c.id)) {
                        await confirmQueue(c.id);
                      } else {
                        await confirmAction(c.id);
                      }
                    } catch (e) {
                      Alert.alert('Could not confirm', e instanceof Error ? e.message : 'Unknown error');
                    }
                  }}
                  onEdit={() =>
                    Alert.alert('Edit', 'Coming soon: adjust title, time, and details before confirming.')
                  }
                  onIgnore={() => (queueIdSet.has(c.id) ? dismissQueue(c.id) : dismissConfirmation(c.id))}
                />
              ))}
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <ChatBubble
            role={item.role === 'user' ? 'user' : 'assistant'}
            text={item.text}
            timeLabel={item.timeLabel}
            sourceCitation={item.sourceCitation}
          />
        )}
        ListFooterComponent={
          isSending ? (
            <View style={styles.typing}>
              <Text style={styles.typingText}>Assistant is typing…</Text>
            </View>
          ) : null
        }
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickRow}>
        {quick.map((q) => (
          <Pressable key={q.label} style={styles.quickChip} onPress={() => setInputText(q.text)}>
            <Text style={styles.quickChipLabel}>{q.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={styles.privacyRow}>
        <Text style={styles.privacyLabel}>Don’t save next message to wiki log</Text>
        <AurvaToggle value={doNotSaveNext} onValueChange={setDoNotSaveNext} />
      </View>
      {micPhase === 'listening' ? (
        <View style={styles.micPanel}>
          <WaveformMock />
          {isNativeRecordingSupported() ? (
            <Text style={styles.recHint}>
              Recording… {Math.round((recState.durationMillis ?? 0) / 1000)}s
            </Text>
          ) : null}
          <View style={styles.micActions}>
            <Pressable
              accessibilityLabel="Cancel recording"
              onPress={() => void onCancelVoice()}
              style={[styles.roundBtn, styles.cancelBtn]}
            >
              <Text style={styles.cancelMark}>×</Text>
            </Pressable>
            <Pressable
              accessibilityLabel="Accept transcription"
              onPress={() => void onAcceptVoice()}
              style={[styles.roundBtn, styles.acceptBtn]}
            >
              <Text style={styles.acceptMark}>✓</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
      <View style={styles.inputRow}>
        <Pressable
          onPress={() => void onMicPress()}
          style={styles.micBtn}
          accessibilityLabel="Voice input"
        >
          <Ionicons name="mic" size={22} color={colors.background} />
        </Pressable>
        <TextInput
          testID="home-chat-input"
          style={styles.input}
          placeholder="Message Aurva"
          placeholderTextColor={colors.textMuted}
          value={inputText}
          onChangeText={setInputText}
          multiline
        />
        <Pressable
          testID="home-send"
          onPress={() => void sendMessage()}
          style={styles.sendBtn}
          accessibilityLabel="Send message"
        >
          <Ionicons name="send" size={18} color={colors.background} />
        </Pressable>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  bannerErr: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    color: colors.danger,
    fontSize: 13,
    backgroundColor: colors.surface,
  },
  list: { padding: 16, paddingBottom: 8, flexGrow: 1 },
  emptyChat: { fontSize: 14, color: colors.textMuted, paddingVertical: 24, textAlign: 'center' },
  queue: { marginBottom: 16 },
  queueTitle: { fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginBottom: 8 },
  typing: { paddingVertical: 8 },
  typingText: { fontSize: 13, color: colors.textMuted },
  quickRow: { paddingHorizontal: 12, paddingBottom: 8, gap: 8 },
  quickChip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  quickChipLabel: { fontSize: 13, color: colors.text },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: 12,
  },
  privacyLabel: { flex: 1, fontSize: 13, color: colors.textSecondary },
  micPanel: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  recHint: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
  micActions: { flexDirection: 'row', justifyContent: 'center', gap: 24 },
  roundBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: { borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  cancelMark: { fontSize: 22, color: colors.text, fontWeight: '500' },
  acceptBtn: { backgroundColor: colors.text },
  acceptMark: { fontSize: 20, color: colors.background, fontWeight: '700' },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  micBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
