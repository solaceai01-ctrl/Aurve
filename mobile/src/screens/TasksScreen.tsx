import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import type { DrawerNavigationProp } from '@react-navigation/drawer';
import { AppScreen } from '../components/AppScreen';
import { TopBar } from '../components/TopBar';
import type { DrawerParamList } from '../navigation/types';
import { seedTasks } from '../mocks/seedData';
import { colors } from '../theme/colors';

export function TasksScreen() {
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();
  const [tasks, setTasks] = useState(seedTasks);
  const allDone = tasks.length > 0 && tasks.every((t) => t.done);

  return (
    <AppScreen>
      <TopBar title="Tasks" onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())} />
      <ScrollView contentContainerStyle={styles.body}>
        {allDone ? (
          <Text style={styles.emptyAll}>All tasks cleared for now. New items will appear after confirmed meeting actions.</Text>
        ) : null}
        {tasks.map((t) => (
          <Pressable
            key={t.id}
            onPress={() =>
              setTasks((prev) => prev.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))
            }
            style={styles.row}
          >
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
