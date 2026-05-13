import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import type { DrawerNavigationProp } from '@react-navigation/drawer';
import { AppScreen } from '../components/AppScreen';
import { AurvaToggle } from '../components/AurvaToggle';
import { TopBar } from '../components/TopBar';
import type { DrawerParamList } from '../navigation/types';
import { useLocalConfirmedActionsStore } from '../stores/useLocalConfirmedActionsStore';
import { colors } from '../theme/colors';

export function RemindersScreen() {
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();
  const items = useLocalConfirmedActionsStore((s) => s.calendarReminders);

  return (
    <AppScreen>
      <TopBar title="Reminders" onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())} />
      <ScrollView contentContainerStyle={styles.body}>
        {items.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>No reminders yet</Text>
            <Text style={styles.emptyBody}>
              Calendar-style reminders appear here when you confirm a calendar suggestion from a
              meeting synthesis. Connect Google to push them to Google Calendar; otherwise they
              stay local.
            </Text>
          </View>
        ) : null}
        {items.map((r) => (
          <View key={r.id} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{r.title}</Text>
              <Text style={styles.meta}>{r.timeLabel} · From meeting confirmation</Text>
            </View>
            <AurvaToggle
              value={r.enabled}
              onValueChange={(v) =>
                useLocalConfirmedActionsStore.setState((s) => ({
                  calendarReminders: s.calendarReminders.map((x) =>
                    x.id === r.id ? { ...x, enabled: v } : x,
                  ),
                }))
              }
            />
          </View>
        ))}
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 14, paddingBottom: 32 },
  emptyWrap: { paddingVertical: 32, gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '600', color: colors.text },
  emptyBody: { fontSize: 14, color: colors.textSecondary, lineHeight: 21 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 15, fontWeight: '600', color: colors.text },
  meta: { marginTop: 4, fontSize: 12, color: colors.textMuted },
});
