import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppScreen } from '../components/AppScreen';
import { ListRow } from '../components/ListRow';
import { TopBar } from '../components/TopBar';
import type { RootStackParamList } from '../navigation/types';
import { usePeopleStore } from '../stores/usePeopleStore';
import { colors } from '../theme/colors';

export function MergePeopleScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const people = usePeopleStore((s) => s.people);
  const mergePeople = usePeopleStore((s) => s.mergePeople);
  const [keepId, setKeepId] = useState<string | null>(null);
  const [removeId, setRemoveId] = useState<string | null>(null);

  const onMerge = () => {
    if (!keepId || !removeId || keepId === removeId) {
      Alert.alert('Merge people', 'Choose two different people: one to keep and one to merge away.');
      return;
    }
    Alert.alert(
      'Merge people',
      'The second person will be removed. Their conversations will be linked to the profile you keep.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Merge',
          style: 'destructive',
          onPress: () => {
            mergePeople(keepId, removeId);
            navigation.goBack();
          },
        },
      ],
    );
  };

  return (
    <AppScreen>
      <TopBar title="Merge duplicate people" onBackPress={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.label}>Keep this profile</Text>
        {people.map((p) => (
          <ListRow
            key={`k_${p.id}`}
            title={p.name}
            subtitle={p.role}
            onPress={() => setKeepId(p.id)}
          />
        ))}
        <Text style={styles.picked}>
          Selected: {keepId ? people.find((p) => p.id === keepId)?.name : '—'}
        </Text>
        <Text style={[styles.label, { marginTop: 16 }]}>Merge away (remove)</Text>
        {people.map((p) => (
          <ListRow
            key={`r_${p.id}`}
            title={p.name}
            subtitle={p.role}
            onPress={() => setRemoveId(p.id)}
          />
        ))}
        <Text style={styles.picked}>
          Selected: {removeId ? people.find((p) => p.id === removeId)?.name : '—'}
        </Text>
        <Pressable style={styles.mergeBtn} onPress={onMerge}>
          <Text style={styles.mergeLabel}>Merge</Text>
        </Pressable>
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, paddingBottom: 40, gap: 4 },
  label: { fontSize: 12, fontWeight: '700', color: colors.textMuted, marginBottom: 6 },
  picked: { fontSize: 13, color: colors.textSecondary, marginTop: 4, marginBottom: 8 },
  mergeBtn: {
    marginTop: 20,
    backgroundColor: colors.text,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  mergeLabel: { color: colors.background, fontWeight: '600', fontSize: 15 },
});
