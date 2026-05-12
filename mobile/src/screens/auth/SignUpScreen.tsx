import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppScreen } from '../../components/AppScreen';
import { TopBar } from '../../components/TopBar';
import type { AuthStackParamList } from '../../navigation/types';
import { useAppStore } from '../../stores/useAppStore';
import { colors } from '../../theme/colors';

export function SignUpScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList, 'SignUp'>>();
  const signUp = useAppStore((s) => s.signUp);
  const logInWithGoogle = useAppStore((s) => s.logInWithGoogle);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);

  const onSubmit = () => {
    setError(null);
    const result = signUp({ fullName, email, password, confirmPassword: confirm });
    if (!result.ok) {
      setError(result.error);
    }
  };

  const onGoogle = () => {
    setGoogleBusy(true);
    void logInWithGoogle().finally(() => setGoogleBusy(false));
  };

  return (
    <AppScreen>
      <TopBar title="Sign up" onBackPress={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Field label="Full name" value={fullName} onChangeText={setFullName} />
        <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <Field label="Password" value={password} onChangeText={setPassword} secure />
        <Field label="Confirm password" value={confirm} onChangeText={setConfirm} secure />
        <Pressable style={styles.primary} onPress={onSubmit}>
          <Text style={styles.primaryLabel}>Create account</Text>
        </Pressable>
        <Pressable style={[styles.secondary, googleBusy && styles.disabled]} onPress={onGoogle} disabled={googleBusy}>
          {googleBusy ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <Text style={styles.secondaryLabel}>Continue with Google</Text>
          )}
        </Pressable>
        <Pressable style={styles.linkRow} onPress={() => navigation.navigate('Login')}>
          <Text style={styles.link}>Already have an account? Log in</Text>
        </Pressable>
      </ScrollView>
    </AppScreen>
  );
}

function Field({
  label,
  value,
  onChangeText,
  secure,
  autoCapitalize,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  secure?: boolean;
  autoCapitalize?: 'none' | 'words';
  keyboardType?: 'email-address' | 'default';
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secure}
        autoCapitalize={autoCapitalize ?? 'words'}
        keyboardType={keyboardType}
        placeholderTextColor={colors.textMuted}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, paddingBottom: 40, gap: 4 },
  error: { color: colors.danger, fontSize: 14, marginBottom: 12, lineHeight: 20 },
  field: { marginBottom: 12 },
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
  primary: {
    marginTop: 16,
    backgroundColor: colors.text,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryLabel: { color: colors.background, fontWeight: '600', fontSize: 16 },
  secondary: {
    marginTop: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.text,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  secondaryLabel: { color: colors.text, fontWeight: '600', fontSize: 16 },
  disabled: { opacity: 0.55 },
  linkRow: { marginTop: 20, alignItems: 'center', paddingVertical: 8 },
  link: { fontSize: 14, color: colors.textSecondary, textDecorationLine: 'underline' },
});
