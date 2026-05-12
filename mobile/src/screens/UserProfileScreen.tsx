import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppScreen } from '../components/AppScreen';
import { TopBar } from '../components/TopBar';
import type { RootStackParamList } from '../navigation/types';
import { useAppStore } from '../stores/useAppStore';
import { colors } from '../theme/colors';

export function UserProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const profile = useAppStore((s) => s.profile);
  const authUser = useAppStore((s) => s.authUser);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const [name, setName] = useState(profile.name ?? authUser?.name ?? '');
  const [email, setEmail] = useState(profile.email ?? authUser?.email ?? '');
  const [age, setAge] = useState(profile.age ?? '');
  const [dob, setDob] = useState(profile.dateOfBirth ?? '');
  const [role, setRole] = useState(profile.role ?? '');
  const [lang, setLang] = useState(profile.preferredLanguage ?? '');

  return (
    <AppScreen>
      <TopBar title="User profile" onBackPress={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text style={styles.hint}>
          Saved locally. Prototype: name and email default from your sign-in; sync will arrive with real backend auth.
        </Text>
        <Field label="Full name" value={name} onChangeText={setName} />
        <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <Field label="Age" value={age} onChangeText={setAge} keyboardType="numeric" />
        <Field label="Date of birth" value={dob} onChangeText={setDob} placeholder="YYYY-MM-DD" />
        <Field label="Work / role" value={role} onChangeText={setRole} />
        <Field label="Preferred language (later)" value={lang} onChangeText={setLang} />
        <Pressable
          style={styles.save}
          onPress={() => {
            updateProfile({
              name: name.trim() || undefined,
              email: email.trim() || undefined,
              age: age.trim() || undefined,
              dateOfBirth: dob.trim() || undefined,
              role: role.trim() || undefined,
              preferredLanguage: lang.trim() || undefined,
            });
            navigation.goBack();
          }}
        >
          <Text style={styles.saveLabel}>Save</Text>
        </Pressable>
      </ScrollView>
    </AppScreen>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  autoCapitalize,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  keyboardType?: 'numeric' | 'default' | 'email-address';
  autoCapitalize?: 'none' | 'words';
}) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize ?? 'words'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, paddingBottom: 32 },
  hint: { fontSize: 13, color: colors.textSecondary, marginBottom: 12, lineHeight: 18 },
  label: { fontSize: 12, fontWeight: '600', color: colors.textMuted, marginBottom: 6 },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
  },
  save: {
    marginTop: 8,
    backgroundColor: colors.text,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveLabel: { color: colors.background, fontWeight: '600', fontSize: 15 },
});
