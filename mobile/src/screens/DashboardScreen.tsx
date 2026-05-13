import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import type { DrawerNavigationProp } from '@react-navigation/drawer';
import { AppScreen } from '../components/AppScreen';
import { TopBar } from '../components/TopBar';
import type { DrawerParamList } from '../navigation/types';
import { useLocalConfirmedActionsStore } from '../stores/useLocalConfirmedActionsStore';
import { usePeopleStore } from '../stores/usePeopleStore';
import { useRecordingsStore } from '../stores/useRecordingsStore';
import { colors } from '../theme/colors';

export function DashboardScreen() {
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();
  const recordings = useRecordingsStore((s) => s.recordings);
  const people = usePeopleStore((s) => s.people);
  const tasks = useLocalConfirmedActionsStore((s) => s.tasks);

  const stats = useMemo(() => {
    const conversations = recordings.filter((r) => r.type !== 'meeting').length;
    const meetings = recordings.filter((r) => r.type === 'meeting').length;
    const tasksDone = tasks.filter((t) => t.done).length;
    const totalSeconds = recordings.reduce((sum, r) => sum + (r.durationSeconds ?? 0), 0);
    const hours = totalSeconds / 3600;
    const topPeople = [...people]
      .map((p) => ({ name: p.name, count: p.conversationIds.length }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    const tagCounts = new Map<string, number>();
    for (const rec of recordings) {
      for (const tag of rec.tags) {
        const name = tag.startsWith('#') ? tag.slice(1) : tag;
        if (!name) continue;
        tagCounts.set(name, (tagCounts.get(name) ?? 0) + 1);
      }
    }
    const topTopics = Array.from(tagCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));
    return {
      conversations,
      meetings,
      tasksDone,
      tasksTotal: tasks.length,
      hours,
      topPeople,
      topTopics,
    };
  }, [recordings, people, tasks]);

  const hasAny = recordings.length > 0 || people.length > 0 || tasks.length > 0;

  return (
    <AppScreen>
      <TopBar title="Dashboard" onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())} />
      <ScrollView contentContainerStyle={styles.body}>
        {!hasAny ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>Nothing to summarise yet</Text>
            <Text style={styles.emptyBody}>
              Your dashboard fills in as you record meetings, identify people, and confirm tasks.
            </Text>
          </View>
        ) : null}
        <View style={styles.grid}>
          <Tile label="Conversations" value={String(stats.conversations)} />
          <Tile label="Meetings" value={String(stats.meetings)} />
          <Tile label="Tasks done" value={`${stats.tasksDone} / ${stats.tasksTotal}`} />
          <Tile label="Hours captured" value={stats.hours > 0 ? stats.hours.toFixed(1) : '—'} />
        </View>
        <Text style={styles.section}>Top people</Text>
        {stats.topPeople.length === 0 ? (
          <Text style={styles.muted}>—</Text>
        ) : (
          stats.topPeople.map((p) => (
            <Text key={p.name} style={styles.line}>
              {p.name} — {p.count} interaction{p.count === 1 ? '' : 's'}
            </Text>
          ))
        )}
        <Text style={[styles.section, { marginTop: 20 }]}>Top topics</Text>
        {stats.topTopics.length === 0 ? (
          <Text style={styles.muted}>—</Text>
        ) : (
          stats.topTopics.map((t) => (
            <Text key={t.name} style={styles.line}>
              {t.name} — {t.count} mention{t.count === 1 ? '' : 's'}
            </Text>
          ))
        )}
      </ScrollView>
    </AppScreen>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, paddingBottom: 32 },
  emptyWrap: { paddingVertical: 24, gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '600', color: colors.text },
  emptyBody: { fontSize: 14, color: colors.textSecondary, lineHeight: 21 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 8 },
  tile: {
    width: '47%',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
  },
  tileValue: { fontSize: 22, fontWeight: '700', color: colors.text },
  tileLabel: { marginTop: 6, fontSize: 12, color: colors.textSecondary },
  section: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 8, marginTop: 16 },
  line: { fontSize: 14, color: colors.textSecondary, marginBottom: 6 },
  muted: { fontSize: 13, color: colors.textMuted },
});
