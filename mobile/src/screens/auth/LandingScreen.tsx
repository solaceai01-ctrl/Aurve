import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppScreen } from '../../components/AppScreen';
import { GoogleAuthEntry } from '../../components/GoogleAuthEntry';
import type { AuthStackParamList } from '../../navigation/types';
import { colors } from '../../theme/colors';

function FeatureCard({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.cardBody}>{body}</Text>
    </View>
  );
}

export function LandingScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList, 'Landing'>>();

  return (
    <AppScreen>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.brand}>Aurva</Text>
        <Text style={styles.headline}>Your personal AI memory assistant.</Text>
        <Text style={styles.subhead}>
          Record conversations, synthesize meetings, remember people, and turn daily speech into organized notes, tasks,
          and memory.
        </Text>
        <Text style={styles.supportLine}>Built for meetings, research, projects, and everyday memory.</Text>

        <View style={styles.grid}>
          <FeatureCard title="Meeting summaries" body="Turn transcripts into decisions, actions, and calendar-ready notes." />
          <FeatureCard title="People memory" body="Keep names, roles, and context linked across conversations." />
          <FeatureCard title="Tasks and follow-ups" body="Review suggestions before anything is committed to your lists." />
          <FeatureCard title="Private mode" body="Keep sensitive items quieter in History when you need it." />
          <FeatureCard
            title="Web and mobile"
            body="Use Aurva in the browser today; the same product direction powers the companion mobile app."
          />
        </View>

        <View style={styles.actions}>
          <Pressable style={styles.primary} onPress={() => navigation.navigate('SignUp')}>
            <Text style={styles.primaryLabel}>Get started</Text>
          </Pressable>
          <Pressable style={styles.secondaryBtn} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.secondaryLabel}>Log in</Text>
          </Pressable>
          <GoogleAuthEntry variant="outline" />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerLine}>
            Privacy-first: you control export, local clear, and what gets saved. Nothing leaves your device except chat
            and meeting calls you send to the Aurva API when configured.
          </Text>
          <Text style={styles.beta}>Prototype preview · Beta</Text>
        </View>
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 40,
  },
  brand: {
    fontSize: 36,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    letterSpacing: -0.5,
    marginBottom: 12,
  },
  headline: {
    fontSize: 22,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
    lineHeight: 30,
    marginBottom: 12,
  },
  subhead: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 10,
  },
  supportLine: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  grid: { gap: 10, marginBottom: 28 },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: colors.background,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 6,
  },
  cardBody: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  actions: { gap: 12 },
  primary: {
    backgroundColor: colors.text,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryLabel: { color: colors.background, fontSize: 16, fontWeight: '600' },
  secondaryBtn: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.text,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  secondaryLabel: { color: colors.text, fontSize: 16, fontWeight: '600' },
  footer: {
    marginTop: 28,
    paddingTop: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: 10,
  },
  footerLine: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
  beta: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    textAlign: 'center',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
});
