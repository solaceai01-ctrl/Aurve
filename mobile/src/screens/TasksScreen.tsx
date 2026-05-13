import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import type { DrawerNavigationProp } from '@react-navigation/drawer';
import { AppScreen } from '../components/AppScreen';
import { TopBar } from '../components/TopBar';
import type { DrawerParamList } from '../navigation/types';
import { seedTasks } from '../mocks/seedData';
import { useLocalConfirmedActionsStore } from '../stores/useLocalConfirmedActionsStore';
import type { TaskMock } from '../types';
import { colors } from '../theme/colors';

export function TasksScreen() {
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();
  const [seedRows, setSeedRows] = useState<TaskMock[]>(() => [...seedTasks]);
  const added = useLocalConfirmedActionsStore((s) => s.tasks);
  const tasks = useMemo(() => [...seedRows, ...added], [seedRows, added]);
  const allDone = tasks.length > 0 && tasks.every((t) => t.done);

  const toggle = (t: TaskMock) => {
    const isAdded = added.some((a) => a.id === t.id);
    if (isAdded) {
      useLocalConfirmedActionsStore.setState((s) => ({
        tasks: s.tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)),
      }));
    } else {
      setSeedRows((prev) => prev.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)));
    }
  };

  return (
    <AppScreen>
      <TopBar title="Tasks" onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())} />
      <ScrollView contentContainerStyle={styles.body}>
        {added.length > 0 ? (
          <Text style={styles.hint}>
            {added.length} task{added.length === 1 ? '' : 's'} from confirmed meeting actions (local only until Google
            sync exists).
          </Text>
        ) : null}
        {allDone ? (
          <Text style={styles.emptyAll}>All tasks cleared for now. New items will appear after confirmed meeting actions.</Text>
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
  hint: { fontSize: 13, color: colors.textSecondary, marginBottom: 4, lineHeight: 19 },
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
