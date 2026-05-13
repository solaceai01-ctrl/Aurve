import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import type { DrawerNavigationProp } from '@react-navigation/drawer';
import { AppScreen } from '../components/AppScreen';
import { TopBar } from '../components/TopBar';
import type { DrawerParamList } from '../navigation/types';
import { useLocalConfirmedActionsStore } from '../stores/useLocalConfirmedActionsStore';
import type { TaskMock } from '../types';
import { colors } from '../theme/colors';

export function TasksScreen() {
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();
  const tasks = useLocalConfirmedActionsStore((s) => s.tasks);
  const allDone = tasks.length > 0 && tasks.every((t) => t.done);

  const toggle = (t: TaskMock) => {
    useLocalConfirmedActionsStore.setState((s) => ({
      tasks: s.tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)),
    }));
  };

  return (
    <AppScreen>
      <TopBar title="Tasks" onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())} />
      <ScrollView contentContainerStyle={styles.body}>
        {tasks.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>No tasks yet</Text>
            <Text style={styles.emptyBody}>
              Tasks appear here when you confirm an action item from a meeting synthesis. Record a
              meeting, then synthesize and confirm the suggested tasks.
            </Text>
          </View>
        ) : null}
        {allDone ? (
          <Text style={styles.emptyAll}>
            All tasks cleared for now. New items will appear after confirmed meeting actions.
          </Text>
        ) : null}
        {tasks.map((t) => (
          <Pressable key={t.id} onPress={() => toggle(t)} style={styles.row}>
            <View style={[styles.check, t.done && styles.checkOn]} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, t.done && styles.titleDone]}>{t.title}</Text>
              <Text style={styles.meta}>
                Due {t.dueLabel} · {t.source}
              </Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 12, paddingBottom: 32 },
  emptyWrap: { paddingVertical: 32, gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '600', color: colors.text },
  emptyBody: { fontSize: 14, color: colors.textSecondary, lineHeight: 21 },
  emptyAll: { fontSize: 14, color: colors.textMuted, marginBottom: 8, lineHeight: 20 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  check: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.text,
    marginTop: 2,
  },
  checkOn: { backgroundColor: colors.text },
  title: { fontSize: 15, fontWeight: '600', color: colors.text },
  titleDone: { textDecorationLine: 'line-through', color: colors.textMuted },
  meta: { marginTop: 4, fontSize: 12, color: colors.textMuted },
});
