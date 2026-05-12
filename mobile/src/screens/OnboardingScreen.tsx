import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppStore } from '../stores/useAppStore';
import { colors } from '../theme/colors';

const steps = [
  {
    title: 'Welcome to Aurva',
    sub: 'Your personal AI memory assistant',
    body: 'Aurva records conversations, transcribes after you stop, and turns speech into searchable memory — with your control.',
    cta: 'Get started',
  },
  {
    title: 'Talk naturally',
    sub: 'Record, then transcribe',
    body: 'Meetings and notes are captured as audio first. Transcripts and synthesis run when you choose — no live transcript by default.',
    cta: 'Next',
  },
  {
    title: 'Confirm important actions',
    sub: 'Calendar, tasks, memory',
    body: 'Suggested changes to external services and sensitive memory go through a confirmation queue before anything is applied.',
    cta: 'Next',
  },
  {
    title: 'Privacy you can trust',
    sub: 'Delete, export, correct',
    body: 'Export a ZIP of your local data, hide private items from History, or skip saving a Home message to the wiki log. In any conversation you can delete audio only, remove the transcript while keeping the summary, rename speakers, or flag memory as wrong.',
    cta: 'Next',
  },
  {
    title: 'You are in control',
    sub: 'Optional voice agent',
    body: 'Custom wake voice stays optional and off by default. You can enable it later from Settings.',
    cta: 'Enter app',
  },
];

export function OnboardingScreen() {
  const complete = useAppStore((s) => s.completeOnboarding);
  const [index, setIndex] = useState(0);
  const s = steps[index];
  return (
    <View style={styles.root}>
      <View style={styles.progress}>
        {steps.map((_, i) => (
          <View key={i} style={[styles.dot, i <= index ? styles.dotOn : styles.dotOff]} />
        ))}
      </View>
      <View style={styles.body}>
        <Text style={styles.title}>{s.title}</Text>
        <Text style={styles.sub}>{s.sub}</Text>
        <Text style={styles.copy}>{s.body}</Text>
      </View>
      <View style={styles.footer}>
        <Pressable
          testID="onboarding-cta"
          style={styles.primary}
          onPress={() => (index < steps.length - 1 ? setIndex(index + 1) : complete())}
        >
          <Text style={styles.primaryLabel}>{s.cta}</Text>
        </Pressable>
        {index > 0 ? (
          <Pressable onPress={() => setIndex(index - 1)} style={styles.back}>
            <Text style={styles.backLabel}>Back</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 28, paddingTop: 48, paddingBottom: 32 },
  progress: { flexDirection: 'row', gap: 6, marginBottom: 36 },
  dot: { flex: 1, height: 3, borderRadius: 2 },
  dotOn: { backgroundColor: colors.text },
  dotOff: { backgroundColor: '#eee' },
  body: { flex: 1, justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '700', color: colors.text, marginBottom: 10 },
  sub: { fontSize: 13, color: colors.textMuted, marginBottom: 16, fontWeight: '500' },
  copy: { fontSize: 15, color: colors.textSecondary, lineHeight: 22 },
  footer: { gap: 10 },
  primary: {
    backgroundColor: colors.text,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryLabel: { color: colors.background, fontSize: 15, fontWeight: '600' },
  back: { paddingVertical: 10, alignItems: 'center' },
  backLabel: { color: colors.textMuted, fontSize: 13 },
});
