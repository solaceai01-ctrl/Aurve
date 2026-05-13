import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import type { DrawerNavigationProp } from '@react-navigation/drawer';
import { AppScreen } from '../components/AppScreen';
import { ListRow } from '../components/ListRow';
import { TopBar } from '../components/TopBar';
import type { DrawerParamList } from '../navigation/types';
import { useRecordingsStore } from '../stores/useRecordingsStore';
import { formatDateLabel } from '../utils/dateLabel';
import { colors } from '../theme/colors';

type ProjectRow = { name: string; lastActivityKey: string; count: number };

export function ProjectsScreen() {
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();
  const recordings = useRecordingsStore((s) => s.recordings);

  const projects = useMemo<ProjectRow[]>(() => {
    const byName = new Map<string, ProjectRow>();
    for (const rec of recordings) {
      for (const tag of rec.tags) {
        const name = tag.startsWith('#') ? tag.slice(1) : tag;
        if (!name) continue;
        const cur = byName.get(name);
        if (cur) {
          cur.count += 1;
          if (rec.dateKey > cur.lastActivityKey) cur.lastActivityKey = rec.dateKey;
        } else {
          byName.set(name, { name, lastActivityKey: rec.dateKey, count: 1 });
        }
      }
    }
    return Array.from(byName.values()).sort((a, b) =>
      a.lastActivityKey < b.lastActivityKey ? 1 : a.lastActivityKey > b.lastActivityKey ? -1 : 0,
    );
  }, [recordings]);

  return (
    <AppScreen>
      <TopBar title="Projects" onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())} />
      <ScrollView contentContainerStyle={styles.body}>
        {projects.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>No projects yet</Text>
            <Text style={styles.emptyBody}>
              Projects group conversations by tag (e.g. <Text style={styles.code}>#thesis</Text>).
              Tag a recording during synthesis to start one.
            </Text>
          </View>
        ) : (
          projects.map((p) => (
            <ListRow
              key={p.name}
              title={p.name}
              subtitle={`${formatDateLabel(p.lastActivityKey)} · ${p.count} recording${p.count === 1 ? '' : 's'}`}
              showChevron={false}
              onPress={() => {}}
            />
          ))
        )}
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  body: { paddingBottom: 32 },
  emptyWrap: { padding: 24, gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '600', color: colors.text },
  emptyBody: { fontSize: 14, color: colors.textSecondary, lineHeight: 21 },
  code: { fontFamily: 'monospace', color: colors.text },
});
