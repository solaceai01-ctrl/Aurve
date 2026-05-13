import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppScreen } from '../../components/AppScreen';
import { GoogleAuthEntry } from '../../components/GoogleAuthEntry';
import type { AuthStackParamList } from '../../navigation/types';
import { colors } from '../../theme/colors';

const FEATURES = [
  {
    title: 'Meeting summaries',
    body: 'Turn transcripts into decisions, action items, and calendar-ready notes — with sources back to the audio.',
  },
  {
    title: 'People memory',
    body: 'Names, roles, and context stay linked across every conversation that mentions them.',
  },
  {
    title: 'Tasks and follow-ups',
    body: 'Every suggested task or event waits in a confirmation queue. Nothing leaves the app until you say so.',
  },
  {
    title: 'Private by default',
    body: 'Toggle Private mode to skip wiki logging. Export or wipe your local data any time.',
  },
  {
    title: 'Local-first wiki',
    body: 'A markdown memory tree lives on your device. Cloud sync is opt-in, not the default.',
  },
  {
    title: 'Web and mobile',
    body: 'The browser app you sign into today is the same product as the iOS / Android build.',
  },
];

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
  const { width } = useWindowDimensions();
  const isWide = width >= 900;
  const isMedium = width >= 600;

  return (
    <AppScreen>
      <ScrollView
        contentContainerStyle={[styles.scroll, isMedium && styles.scrollWide]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.heroWrap, isWide && styles.heroWrapWide]}>
          <View style={[styles.heroText, isWide && styles.heroTextWide]}>
            <Text style={styles.brand}>Aurva</Text>
            <Text style={[styles.headline, isWide && styles.headlineWide]}>
              Your personal AI memory assistant.
            </Text>
            <Text style={styles.subhead}>
              Record conversations, synthesize meetings, remember people, and turn daily speech into
              organized notes, tasks, and memory.
            </Text>
            <Text style={styles.supportLine}>
              Built for meetings, research, projects, and everyday memory.
            </Text>
            <View style={[styles.actions, isWide && styles.actionsWide]}>
              <Pressable style={styles.primary} onPress={() => navigation.navigate('SignUp')}>
                <Text style={styles.primaryLabel}>Get started</Text>
              </Pressable>
              <Pressable style={styles.secondaryBtn} onPress={() => navigation.navigate('Login')}>
                <Text style={styles.secondaryLabel}>Log in</Text>
              </Pressable>
              <GoogleAuthEntry variant="outline" />
            </View>
          </View>
          {isWide ? (
            <View style={styles.heroAside}>
              <View style={styles.heroCard}>
                <Text style={styles.heroCardTitle}>How it works</Text>
                <Text style={styles.heroCardLine}>1 — Record a meeting or short voice note.</Text>
                <Text style={styles.heroCardLine}>2 — Stop. Aurva transcribes and synthesizes.</Text>
                <Text style={styles.heroCardLine}>
                  3 — Review the summary, tasks, and memory updates.
                </Text>
                <Text style={styles.heroCardLine}>4 — Confirm. Anything else stays local.</Text>
              </View>
            </View>
          ) : null}
        </View>

        <View style={[styles.grid, isMedium && styles.gridTwoCol]}>
          {FEATURES.map((f) => (
            <View key={f.title} style={isMedium ? styles.gridCellWide : styles.gridCell}>
              <FeatureCard title={f.title} body={f.body} />
            </View>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerLine}>
            Privacy-first: you control export, local clear, and what gets saved. Nothing leaves your
            device except the chat and meeting calls you send to the Aurva API.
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
    paddingBottom: 48,
  },
  scrollWide: {
    paddingHorizontal: 48,
    paddingTop: 56,
    maxWidth: 1120,
    width: '100%',
    alignSelf: 'center',
  },
  heroWrap: {
    flexDirection: 'column',
    gap: 24,
    marginBottom: 36,
  },
  heroWrapWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 64,
  },
  heroText: {},
  heroTextWide: { flex: 1.2 },
  heroAside: { flex: 1 },
  heroCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 24,
    backgroundColor: colors.surface,
    gap: 10,
  },
  heroCardTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 4 },
  heroCardLine: { fontSize: 14, color: colors.textSecondary, lineHeight: 21 },
  brand: {
    fontSize: 36,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: -0.5,
    marginBottom: 16,
  },
  headline: {
    fontSize: 26,
    fontWeight: '600',
    color: colors.text,
    lineHeight: 34,
    marginBottom: 14,
  },
  headlineWide: {
    fontSize: 36,
    lineHeight: 44,
  },
  subhead: {
    fontSize: 16,
    color: colors.textSecondary,
    lineHeight: 25,
    marginBottom: 10,
  },
  supportLine: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
    lineHeight: 22,
    marginBottom: 24,
  },
  grid: { gap: 12, marginBottom: 36 },
  gridTwoCol: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gridCell: { width: '100%' },
  gridCellWide: { width: '50%', padding: 6 },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: 14,
    paddingVertical: 18,
    paddingHorizontal: 20,
    backgroundColor: colors.background,
    height: '100%',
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
  actionsWide: { maxWidth: 420 },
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
    marginTop: 16,
    paddingTop: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: 12,
  },
  footerLine: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 600,
    alignSelf: 'center',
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
