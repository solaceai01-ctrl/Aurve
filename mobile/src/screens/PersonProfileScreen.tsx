import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppScreen } from '../components/AppScreen';
import { ListRow } from '../components/ListRow';
import { TopBar } from '../components/TopBar';
import type { RootStackParamList } from '../navigation/types';
import { recordingById, usePeopleStore } from '../stores/usePeopleStore';
import { formatDateLabel } from '../utils/dateLabel';
import { colors } from '../theme/colors';

export function PersonProfileScreen() {
  const route = useRoute();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { personId } = route.params as { personId: string };
  const person = usePeopleStore((s) => s.people.find((p) => p.id === personId));

  if (!person) {
    return (
      <AppScreen>
        <TopBar title="Person" onBackPress={() => navigation.goBack()} />
        <View style={styles.center}>
          <Text style={styles.muted}>Person not found.</Text>
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <TopBar title={person.name} subtitle={person.role} onBackPress={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.label}>Relationship</Text>
        <Text style={styles.value}>{person.relationship ?? '—'}</Text>
        <Text style={styles.label}>Context</Text>
        <Text style={styles.value}>{person.context ?? '—'}</Text>
        <Text style={styles.label}>Topics</Text>
        <Text style={styles.value}>{person.topics.length ? person.topics.join(', ') : '—'}</Text>
        <Text style={styles.label}>Next action</Text>
        <Text style={styles.value}>{person.nextAction ?? '—'}</Text>
        <Text style={[styles.label, { marginTop: 16 }]}>Conversations</Text>
        {person.conversationIds.map((id) => {
          const rec = recordingById(id);
          if (!rec) return null;
          return (
            <ListRow
              key={id}
              title={rec.title}
              subtitle={`${formatDateLabel(rec.dateKey, rec.dateLabel)} · ${rec.startTime}`}
              onPress={() => navigation.navigate('ConversationDetail', { recordingId: id })}
            />
          );
        })}
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  body: { padding: 16, paddingBottom: 32, gap: 6 },
  label: { fontSize: 12, fontWeight: '600', color: colors.textMuted, marginTop: 8 },
  value: { fontSize: 15, color: colors.text, lineHeight: 21 },
  muted: { fontSize: 14, color: colors.textMuted },
});
