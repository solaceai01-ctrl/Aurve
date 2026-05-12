import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import type { DrawerNavigationProp } from '@react-navigation/drawer';
import { AppScreen } from '../components/AppScreen';
import { AurvaToggle } from '../components/AurvaToggle';
import { TopBar } from '../components/TopBar';
import type { DrawerParamList } from '../navigation/types';
import { seedReminders } from '../mocks/seedData';
import { colors } from '../theme/colors';

export function RemindersScreen() {
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();
  const [items, setItems] = useState(seedReminders);

  return (
    <AppScreen>
      <TopBar title="Reminders" onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())} />
      <ScrollView contentContainerStyle={styles.body}>
        {items.map((r) => (
          <View key={r.id} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{r.title}</Text>
              <Text style={styles.meta}>{r.timeLabel}</Text>
            </View>
            <AurvaToggle
              value={r.enabled}
              onValueChange={(v) => setItems((prev) => prev.map((x) => (x.id === r.id ? { ...x, enabled: v } : x)))}
            />
          </View>
        ))}
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 14, paddingBottom: 32 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 15, fontWeight: '600', color: colors.text },
  meta: { marginTop: 4, fontSize: 12, color: colors.textMuted },
});
