import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppScreen } from '../components/AppScreen';
import { TopBar } from '../components/TopBar';
import { shareExportZip } from '../services/dataExportService';
import type { RootStackParamList } from '../navigation/types';
import { clearAllLocalAppState } from '../services/clearLocalAppState';
import { useAppStore } from '../stores/useAppStore';
import { usePeopleStore } from '../stores/usePeopleStore';
import { useRecordingsStore } from '../stores/useRecordingsStore';
import { colors } from '../theme/colors';

export function DataPrivacyScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [busy, setBusy] = useState(false);

  const confirmClearLocal = () => {
    Alert.alert(
      'Clear local app data',
      'This removes saved sign-in and all local Aurva data in this browser or device (chat, people, recordings in local storage). Nothing is sent to the server. You will return to the public landing / sign-in flow.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                await clearAllLocalAppState();
              } catch (e) {
                Alert.alert('Clear failed', e instanceof Error ? e.message : 'Unknown error');
              }
            })();
          },
        },
      ],
    );
  };

  const exportZip = async () => {
    setBusy(true);
    try {
      const bundle = {
        exportVersion: 1 as const,
        exportedAt: new Date().toISOString(),
        recordings: useRecordingsStore.getState().recordings,
        people: usePeopleStore.getState().people,
        chatMessages: useAppStore.getState().messages,
      };
      const res = await shareExportZip(bundle);
      Alert.alert(res.ok ? 'Export' : 'Could not export', res.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen>
      <TopBar title="Privacy & data" onBackPress={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.lead}>
          Control what Aurva keeps locally. This export covers recordings, people, and Home chat
          in the app state. Google Calendar / Drive sync runs through the Aurva backend when
          you connect Google in Settings.
        </Text>
        <Pressable
          style={[styles.primary, busy && styles.disabled]}
          disabled={busy}
          onPress={() => void exportZip()}
        >
          <Text style={styles.primaryLabel}>{busy ? 'Preparing…' : 'Export all data as ZIP'}</Text>
        </Pressable>
        <Text style={styles.hint}>
          On web, you get a browser download. On device, the system share sheet opens with a zip in cache.
        </Text>
        <Pressable style={styles.secondary} onPress={confirmClearLocal}>
          <Text style={styles.secondaryLabel}>Clear local app data</Text>
        </Pressable>
        <Text style={styles.hint}>
          Use this to verify a fresh install or sign-out flow. Does not change your account on the server.
        </Text>
        <Text style={styles.section}>In this build</Text>
        <Text style={styles.bullet}>• Home: “Don’t save to wiki” skips the local wiki log line for the next send.</Text>
        <Text style={styles.bullet}>• Private mode (Settings) skips wiki logging and marks new meetings private.</Text>
        <Text style={styles.bullet}>• History: hide private entries when the toggle is on.</Text>
        <Text style={styles.bullet}>• Conversation detail: delete audio, strip transcript, mark memory wrong, rename speaker labels.</Text>
        <Text style={styles.bullet}>• People: merge duplicate profiles.</Text>
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, paddingBottom: 40, gap: 12 },
  lead: { fontSize: 14, color: colors.textSecondary, lineHeight: 21 },
  primary: {
    marginTop: 8,
    backgroundColor: colors.text,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryLabel: { color: colors.background, fontWeight: '600', fontSize: 15 },
  secondary: {
    marginTop: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.text,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryLabel: { color: colors.text, fontWeight: '600', fontSize: 15 },
  disabled: { opacity: 0.55 },
  hint: { fontSize: 12, color: colors.textMuted, lineHeight: 18 },
  section: { marginTop: 20, fontSize: 13, fontWeight: '700', color: colors.text },
  bullet: { fontSize: 13, color: colors.textSecondary, lineHeight: 20 },
});
