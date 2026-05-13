import { useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import type { DrawerNavigationProp } from '@react-navigation/drawer';
import { AppScreen } from '../components/AppScreen';
import { ChatBubble } from '../components/ChatBubble';
import { ConfirmationCard } from '../components/ConfirmationCard';
import { TopBar } from '../components/TopBar';
import { AurvaToggle } from '../components/AurvaToggle';
import type { DrawerParamList } from '../navigation/types';
import { useAppStore } from '../stores/useAppStore';
import { useConfirmationQueueStore } from '../stores/useConfirmationQueueStore';
import { confirmationSyncFootnote } from '../utils/confirmationHints';
import { colors } from '../theme/colors';
import type { ChatMessage } from '../types';
import { startWebAudioRecording, type WebAudioRecordingHandle } from '../services/webMediaRecorder';
import { transcribeWebBase64 } from '../services/transcriptionService';

export function HomeScreen() {
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();
  const [micError, setMicError] = useState<string | null>(null);

  const messages = useAppStore((s) => s.messages);
  const inputText = useAppStore((s) => s.inputText);
  const setInputText = useAppStore((s) => s.setInputText);
  const sendMessage = useAppStore((s) => s.sendMessage);
  const isSending = useAppStore((s) => s.isSending);
  const micPhase = useAppStore((s) => s.micPhase);
  const setMicPhase = useAppStore((s) => s.setMicPhase);
  const confirmations = useAppStore((s) => s.confirmations);
  const dismissConfirmation = useAppStore((s) => s.dismissConfirmation);
  const confirmAction = useAppStore((s) => s.confirmAction);
  const googleAccessToken = useAppStore((s) => s.googleAccessToken);
  const queueItems = useConfirmationQueueStore((s) => s.items);
  const dismissQueue = useConfirmationQueueStore((s) => s.dismiss);
  const confirmQueue = useConfirmationQueueStore((s) => s.confirm);

  const mergedConfirmations = useMemo(() => {
    const qids = new Set(queueItems.map((q) => q.id));
    return [...queueItems, ...confirmations.filter((c) => !qids.has(c.id))];
  }, [queueItems, confirmations]);

  const queueIdSet = useMemo(() => new Set(queueItems.map((q) => q.id)), [queueItems]);
  const doNotSaveNext = useAppStore((s) => s.doNotSaveNextHomeMessage);
  const setDoNotSaveNext = useAppStore((s) => s.setDoNotSaveNextHomeMessage);
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const webRecRef = useRef<WebAudioRecordingHandle | null>(null);

  const quick = [
    { label: 'Today', text: 'What should I focus on today?' },
    { label: 'Task', text: 'Turn my latest note into tasks.' },
    { label: 'Notes', text: 'Capture a short note about my afternoon.' },
    { label: 'Meeting', text: 'Open meeting mode checklist.' },
  ];

  const onMicPress = () => {
    setMicError(null);
    void (async () => {
      if (micPhase === 'listening' && webRecRef.current) {
        const handle = webRecRef.current;
        webRecRef.current = null;
        try {
          const { base64, mimeType } = await handle.stop();
          setMicPhase('idle');
          const segments = await transcribeWebBase64(base64, mimeType);
          const text = segments.map((s) => s.text).join(' ').trim();
          const prev = useAppStore.getState().inputText.trim();
          useAppStore.getState().setInputText(prev ? `${prev} ${text}`.trim() : text);
        } catch (e) {
          setMicError(e instanceof Error ? e.message : 'Transcription failed.');
          setMicPhase('idle');
        }
        return;
      }
      try {
        const handle = await startWebAudioRecording({ maxMs: 120_000 });
        webRecRef.current = handle;
        setMicPhase('listening');
      } catch (e) {
        setMicError(e instanceof Error ? e.message : 'Could not access microphone.');
        setMicPhase('idle');
      }
    })();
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
      <View style={styles.inputRow}>
        <Pressable
          onPress={onMicPress}
          style={[styles.micBtn, micPhase === 'listening' && styles.micBtnActive]}
          accessibilityLabel={micPhase === 'listening' ? 'Stop recording and transcribe' : 'Start voice input'}
        >
          <Text style={styles.iconGlyph}>{micPhase === 'listening' ? '■' : '🎙'}</Text>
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
          <Text style={styles.sendGlyph}>➤</Text>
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
  micBtnActive: { backgroundColor: colors.danger },
  iconGlyph: { fontSize: 18, lineHeight: 22 },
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
  sendGlyph: { fontSize: 16, color: colors.background, fontWeight: '700' },
});
