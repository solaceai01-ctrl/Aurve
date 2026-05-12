import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import type { DrawerNavigationProp } from '@react-navigation/drawer';
import type { NavigationProp, ParamListBase } from '@react-navigation/native';
import { AppScreen } from '../components/AppScreen';
import { ListRow } from '../components/ListRow';
import { TopBar } from '../components/TopBar';
import { navigateFromDrawer } from '../navigation/navigateFromDrawer';
import type { DrawerParamList } from '../navigation/types';
import { useRecordingsStore } from '../stores/useRecordingsStore';
import { usePeopleStore } from '../stores/usePeopleStore';
import type { Person, Recording } from '../types';
import { colors } from '../theme/colors';

export function SearchScreen() {
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();
  const navBase = useNavigation<NavigationProp<ParamListBase>>();
  const recordings = useRecordingsStore((s) => s.recordings);
  const people = usePeopleStore((s) => s.people);
  const [q, setQ] = useState('');
  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return { recordings: [] as Recording[], people: [] as Person[] };
    return {
      recordings: recordings.filter(
        (r) =>
          r.title.toLowerCase().includes(needle) ||
          (r.summary?.toLowerCase().includes(needle) ?? false) ||
          r.tags.some((t) => t.toLowerCase().includes(needle)),
      ),
      people: people.filter((p) => p.name.toLowerCase().includes(needle) || p.role?.toLowerCase().includes(needle)),
    };
  }, [q, recordings, people]);

  return (
    <AppScreen>
      <TopBar title="Search" onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())} />
      <View style={styles.searchBar}>
        <TextInput
          style={styles.input}
          placeholder="Search memory, people, tags…"
          placeholderTextColor={colors.textMuted}
          value={q}
          onChangeText={setQ}
        />
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.section}>Recordings</Text>
        {results.recordings.length === 0 ? (
          <Text style={styles.empty}>{q.trim() ? 'No recording matches.' : 'Type to search your local memory.'}</Text>
        ) : (
          results.recordings.map((r) => (
            <ListRow
              key={r.id}
              title={r.title}
              subtitle={r.summary}
              onPress={() => navigateFromDrawer(navBase, 'ConversationDetail', { recordingId: r.id })}
            />
          ))
        )}
        <Text style={[styles.section, { marginTop: 20 }]}>People</Text>
        {results.people.length === 0 ? (
          <Text style={styles.empty}>{q.trim() ? 'No people matches.' : ''}</Text>
        ) : (
          results.people.map((p) => (
            <ListRow
              key={p.id}
              title={p.name}
              subtitle={p.role}
              onPress={() => navigateFromDrawer(navBase, 'PersonProfile', { personId: p.id })}
            />
          ))
        )}
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  searchBar: { paddingHorizontal: 16, paddingBottom: 8 },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
  },
  body: { paddingHorizontal: 16, paddingBottom: 32 },
  section: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 8 },
  empty: { fontSize: 14, color: colors.textMuted },
});
