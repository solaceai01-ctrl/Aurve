import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import type { DrawerNavigationProp } from '@react-navigation/drawer';
import { AppScreen } from '../components/AppScreen';
import { ListRow } from '../components/ListRow';
import { SectionHeader } from '../components/SectionHeader';
import { TopBar } from '../components/TopBar';
import { navigateFromDrawer } from '../navigation/navigateFromDrawer';
import type { DrawerParamList } from '../navigation/types';
import { usePeopleStore } from '../stores/usePeopleStore';
import { colors } from '../theme/colors';
import type { NavigationProp, ParamListBase } from '@react-navigation/native';

export function PeopleScreen() {
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();
  const navBase = useNavigation<NavigationProp<ParamListBase>>();
  const people = usePeopleStore((s) => s.people);
  const unknown = usePeopleStore((s) => s.unknownVoices.filter((v) => v.status === 'unreviewed'));

  return (
    <AppScreen>
      <TopBar title="People" onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())} />
      <ScrollView contentContainerStyle={styles.body}>
        <SectionHeader title="Known people" />
        {people.map((p) => (
          <ListRow
            key={p.id}
            title={p.name}
            subtitle={[p.role, p.lastSeen].filter(Boolean).join(' · ')}
            onPress={() => navigateFromDrawer(navBase, 'PersonProfile', { personId: p.id })}
          />
        ))}
        <SectionHeader title="Unidentified voices" description="Link a sample to a person after review." />
        {unknown.length === 0 ? (
          <Text style={styles.empty}>No unidentified voices.</Text>
        ) : (
          unknown.map((v) => (
            <ListRow
              key={v.id}
              title={v.label}
              subtitle={v.suggestedContext}
              onPress={() => navigateFromDrawer(navBase, 'LinkUnknownVoice', { voiceId: v.id })}
            />
          ))
        )}
        <SectionHeader title="Corrections" />
        <ListRow
          title="Merge duplicate people"
          subtitle="Combine two profiles and keep one"
          onPress={() => navigateFromDrawer(navBase, 'MergePeople')}
        />
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  body: { paddingBottom: 32 },
  empty: { paddingHorizontal: 16, fontSize: 14, color: colors.textMuted },
});
