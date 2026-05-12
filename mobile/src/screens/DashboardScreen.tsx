import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import type { DrawerNavigationProp } from '@react-navigation/drawer';
import { AppScreen } from '../components/AppScreen';
import { TopBar } from '../components/TopBar';
import type { DrawerParamList } from '../navigation/types';
import { colors } from '../theme/colors';

export function DashboardScreen() {
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();

  return (
    <AppScreen>
      <TopBar title="Dashboard" onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())} />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.grid}>
          <Tile label="Conversations" value="8" />
          <Tile label="Meetings" value="3" />
          <Tile label="Tasks done" value="5 / 12" />
          <Tile label="Hours captured" value="12.5" />
        </View>
        <Text style={styles.section}>Top people</Text>
        <Text style={styles.line}>Prof. David — 12 interactions</Text>
        <Text style={styles.line}>Sam — 7 interactions</Text>
        <Text style={styles.line}>Musyyab — 4 interactions</Text>
        <Text style={[styles.section, { marginTop: 20 }]}>Top topics</Text>
        <Text style={styles.line}>Thesis — 34 mentions</Text>
        <Text style={styles.line}>Signal processing — 18 mentions</Text>
        <Text style={styles.line}>Paper — 15 mentions</Text>
        <Text style={[styles.section, { marginTop: 20 }]}>Sentiment (mock)</Text>
        <Text style={styles.line}>Positive 65% · Neutral 25% · Negative 10%</Text>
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
  section: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 8, marginTop: 8 },
  line: { fontSize: 14, color: colors.textSecondary, marginBottom: 6 },
});
