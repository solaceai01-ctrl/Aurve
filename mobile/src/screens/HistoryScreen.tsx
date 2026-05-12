import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import type { DrawerNavigationProp } from '@react-navigation/drawer';
import type { NavigationProp, ParamListBase } from '@react-navigation/native';
import { AppScreen } from '../components/AppScreen';
import { TopBar } from '../components/TopBar';
import { navigateFromDrawer } from '../navigation/navigateFromDrawer';
import type { DrawerParamList } from '../navigation/types';
import { useHistoryRecordings } from '../stores/useMeetingStore';
import { colors } from '../theme/colors';
import type { Recording } from '../types';

function addDays(base: Date, delta: number) {
  const d = new Date(base);
  d.setDate(d.getDate() + delta);
  return d;
}

function toKey(d: Date) {
  return d.toISOString().slice(0, 10);
}

function labelForKey(key: string, today: Date) {
  const tKey = toKey(today);
  const y = new Date(today);
  y.setDate(y.getDate() - 1);
  if (key === tKey) return 'Today';
  if (key === toKey(y)) return 'Yesterday';
  const [y0, m, day] = key.split('-');
  return `${m}/${day}/${y0?.slice(2)}`;
}

export function HistoryScreen() {
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();
  const navBase = useNavigation<NavigationProp<ParamListBase>>();
  const recordings = useHistoryRecordings();
  const today = useMemo(() => new Date(), []);
  const strip = useMemo(() => {
    const keys: string[] = [];
    for (let i = 0; i < 14; i += 1) {
      keys.push(toKey(addDays(today, -i)));
    }
    return keys;
  }, [today]);
  const [selectedKey, setSelectedKey] = useState(toKey(today));

  const dayItems = recordings.filter((r) => r.dateKey === selectedKey);

  const openRecording = (r: Recording) => {
    navigateFromDrawer(navBase, 'ConversationDetail', { recordingId: r.id });
  };

  return (
    <AppScreen>
      <TopBar title="History" onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip}>
        {strip.map((key) => {
          const active = key === selectedKey;
          return (
            <Pressable key={key} onPress={() => setSelectedKey(key)} style={[styles.dayChip, active && styles.dayChipOn]}>
              <Text style={[styles.dayChipLabel, active && styles.dayChipLabelOn]}>{labelForKey(key, today)}</Text>
              <Text style={[styles.dayKey, active && styles.dayChipLabelOn]}>{key.slice(5)}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <ScrollView contentContainerStyle={styles.list}>
        {dayItems.length === 0 ? (
          <Text style={styles.empty}>No recordings for this day.</Text>
        ) : (
          dayItems.map((r) => (
            <Pressable key={r.id} onPress={() => openRecording(r)} style={styles.card}>
              <View style={styles.cardTitleRow}>
                <Text style={styles.cardTitle}>{r.title}</Text>
                {r.isPrivate ? <Text style={styles.privatePill}>Private</Text> : null}
              </View>
              <Text style={styles.cardMeta}>
                {r.startTime} · {Math.round(r.durationSeconds / 60)} min
              </Text>
              {r.summary ? <Text style={styles.cardSummary}>{r.summary}</Text> : null}
            </Pressable>
          ))
        )}
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  strip: { maxHeight: 72, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  dayChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginHorizontal: 6,
    marginVertical: 10,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  dayChipOn: { backgroundColor: colors.text, borderColor: colors.text },
  dayChipLabel: { fontSize: 12, fontWeight: '600', color: colors.text },
  dayChipLabelOn: { color: colors.background },
  dayKey: { marginTop: 2, fontSize: 11, color: colors.textMuted },
  list: { padding: 16, paddingBottom: 32, gap: 12 },
  empty: { fontSize: 14, color: colors.textMuted },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
  },
  cardTitle: { fontSize: 16, fontWeight: '600', color: colors.text, flex: 1 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  privatePill: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.text,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  cardMeta: { marginTop: 4, fontSize: 12, color: colors.textMuted },
  cardSummary: { marginTop: 8, fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
});
