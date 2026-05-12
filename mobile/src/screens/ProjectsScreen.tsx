import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import type { DrawerNavigationProp } from '@react-navigation/drawer';
import { AppScreen } from '../components/AppScreen';
import { ListRow } from '../components/ListRow';
import { TopBar } from '../components/TopBar';
import type { DrawerParamList } from '../navigation/types';
import { seedProjects } from '../mocks/seedData';
import { colors } from '../theme/colors';

export function ProjectsScreen() {
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();

  return (
    <AppScreen>
      <TopBar title="Projects" onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())} />
      <ScrollView contentContainerStyle={styles.body}>
        {seedProjects.map((p) => (
          <ListRow
            key={p.id}
            title={p.name}
            subtitle={`${p.lastActivity} · ${p.recordingCount} linked recordings`}
            onPress={() => {}}
            showChevron={false}
          />
        ))}
        <Text style={styles.footnote}>Project drill-down is mock-only in Phase 1.</Text>
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  body: { paddingBottom: 32 },
  footnote: { paddingHorizontal: 16, marginTop: 12, fontSize: 12, color: colors.textMuted },
});
