import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppScreen } from '../components/AppScreen';
import { TopBar } from '../components/TopBar';
import type { RootStackParamList } from '../navigation/types';
import { listWikiRelativePaths, wikiOverviewText } from '../services/wikiService';
import { colors } from '../theme/colors';

export function WikiOverviewScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [paths, setPaths] = useState<string[]>([]);
  const [overview, setOverview] = useState<{ mode: string; index: string; logTail: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [p, o] = await Promise.all([listWikiRelativePaths(), wikiOverviewText()]);
      setPaths(p);
      setOverview(o);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load wiki.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <AppScreen>
      <TopBar title="LLM Wiki (local)" onBackPress={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.body}>
        <Pressable style={styles.refresh} onPress={() => void load()}>
          <Text style={styles.refreshLabel}>Load / refresh</Text>
        </Pressable>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {overview ? (
          <View style={styles.card}>
            <Text style={styles.label}>Storage</Text>
            <Text style={styles.value}>
              {overview.mode === 'disk' ? 'App documents (Aurva Wiki folder)' : 'In-memory (web / no documents dir)'}
            </Text>
            <Text style={styles.label}>Index preview</Text>
            <Text style={styles.mono}>{overview.index.slice(0, 600)}{overview.index.length > 600 ? '…' : ''}</Text>
            <Text style={styles.label}>Log (tail)</Text>
            <Text style={styles.mono}>{overview.logTail || '—'}</Text>
          </View>
        ) : (
          <Text style={styles.hint}>Tap refresh to read the local wiki tree.</Text>
        )}
        <Text style={styles.section}>Files ({paths.length})</Text>
        {paths.map((p) => (
          <Text key={p} style={styles.pathLine}>
            /Aurva Wiki/{p}
          </Text>
        ))}
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, paddingBottom: 40, gap: 12 },
  refresh: {
    alignSelf: 'flex-start',
    backgroundColor: colors.text,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  refreshLabel: { color: colors.background, fontWeight: '600', fontSize: 14 },
  error: { color: colors.danger, fontSize: 14 },
  hint: { fontSize: 14, color: colors.textMuted },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  label: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginTop: 4 },
  value: { fontSize: 14, color: colors.text, lineHeight: 20 },
  mono: { fontSize: 11, color: colors.text, fontFamily: 'monospace', lineHeight: 16 },
  section: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 8 },
  pathLine: { fontSize: 12, color: colors.textSecondary, marginBottom: 4, fontFamily: 'monospace' },
});
