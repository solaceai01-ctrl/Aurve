import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppScreen } from '../components/AppScreen';
import { TopBar } from '../components/TopBar';
import type { RootStackParamList } from '../navigation/types';
import { recordingById, usePeopleStore } from '../stores/usePeopleStore';
import { colors } from '../theme/colors';

export function LinkUnknownVoiceScreen() {
  const route = useRoute();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { voiceId } = route.params as { voiceId: string };
  const voice = usePeopleStore((s) => s.unknownVoices.find((v) => v.id === voiceId));
  const linkVoice = usePeopleStore((s) => s.linkVoice);
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [context, setContext] = useState('');

  const rec = voice ? recordingById(voice.recordingId) : undefined;

  if (!voice) {
    return (
      <AppScreen>
        <TopBar title="Voice" onBackPress={() => navigation.goBack()} />
        <View style={styles.center}>
          <Text style={styles.muted}>Voice sample not found.</Text>
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <TopBar title="Identify voice" onBackPress={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text style={styles.helper}>
          Source: {rec?.title ?? 'Unknown recording'} · {voice.label}
        </Text>
        <Pressable
          style={[styles.play, styles.playDisabled]}
          disabled
          accessibilityState={{ disabled: true }}
        >
          <Text style={styles.playLabel}>Play short sample (coming soon)</Text>
        </Pressable>
        <Text style={styles.label}>Name</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Full name" />
        <Text style={styles.label}>Relationship</Text>
        <TextInput
          style={styles.input}
          value={relationship}
          onChangeText={setRelationship}
          placeholder="Colleague, professor, friend…"
        />
        <Text style={styles.label}>Context</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={context}
          onChangeText={setContext}
          placeholder="Where you know them from, projects, etc."
          multiline
        />
        <Pressable
          style={[styles.save, !name.trim() && styles.saveDisabled]}
          disabled={!name.trim()}
          onPress={() => {
            linkVoice(voice.id, name.trim(), relationship.trim() || undefined, context.trim() || undefined);
            navigation.goBack();
          }}
        >
          <Text style={styles.saveLabel}>Save person and link voice</Text>
        </Pressable>
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  body: { padding: 16, gap: 10, paddingBottom: 32 },
  helper: { fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
  play: {
    alignSelf: 'flex-start',
    marginTop: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.text,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  playDisabled: { opacity: 0.55 },
  playLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
  label: { fontSize: 12, fontWeight: '600', color: colors.textMuted, marginTop: 8 },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
  },
  multiline: { minHeight: 88, textAlignVertical: 'top' },
  save: {
    marginTop: 12,
    backgroundColor: colors.text,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveDisabled: { opacity: 0.4 },
  saveLabel: { color: colors.background, fontWeight: '600', fontSize: 15 },
  muted: { fontSize: 14, color: colors.textMuted },
});
