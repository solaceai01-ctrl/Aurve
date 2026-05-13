import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import type { DrawerNavigationProp } from '@react-navigation/drawer';
import { AppScreen } from '../components/AppScreen';
import { AurvaToggle } from '../components/AurvaToggle';
import { TopBar } from '../components/TopBar';
import type { DrawerParamList } from '../navigation/types';
import { seedReminders } from '../mocks/seedData';
import { useLocalConfirmedActionsStore } from '../stores/useLocalConfirmedActionsStore';
import type { ReminderMock } from '../types';
import { colors } from '../theme/colors';

export function RemindersScreen() {
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();
  const [seedRows, setSeedRows] = useState<ReminderMock[]>(() => [...seedReminders]);
  const fromMeetings = useLocalConfirmedActionsStore((s) => s.calendarReminders);
  const items = useMemo(() => [...seedRows, ...fromMeetings], [seedRows, fromMeetings]);

  return (
    <AppScreen>
      <TopBar title="Reminders" onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())} />
      <ScrollView contentContainerStyle={styles.body}>
        {fromMeetings.length > 0 ? (
          <Text style={styles.hint}>
            Calendar-style placeholders from confirmed meetings appear below (local only until Google Calendar is
            connected).
          </Text>
        ) : null}
        {items.map((r) => {
          const isFromMeeting = fromMeetings.some((m) => m.id === r.id);
          return (
            <View key={r.id} style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{r.title}</Text>
                <Text style={styles.meta}>
                  {r.timeLabel}
                  {isFromMeeting ? ' · From meeting confirmation' : ''}
                </Text>
              </View>
              <AurvaToggle
                value={r.enabled}
                onValueChange={(v) => {
                  if (isFromMeeting) {
                    useLocalConfirmedActionsStore.setState((s) => ({
                      calendarReminders: s.calendarReminders.map((x) => (x.id === r.id ? { ...x, enabled: v } : x)),
                    }));
                  } else {
                    setSeedRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, enabled: v } : x)));
                  }
                }}
              />
            </View>
          );
        })}
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 14, paddingBottom: 32 },
  hint: { fontSize: 13, color: colors.textSecondary, marginBottom: 4, lineHeight: 19 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 15, fontWeight: '600', color: colors.text },
  meta: { marginTop: 4, fontSize: 12, color: colors.textMuted },
});
