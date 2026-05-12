import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppScreen } from '../../components/AppScreen';
import { GoogleAuthEntry } from '../../components/GoogleAuthEntry';
import { TopBar } from '../../components/TopBar';
import type { AuthStackParamList } from '../../navigation/types';
import { useAppStore } from '../../stores/useAppStore';
import { colors } from '../../theme/colors';

export function SignUpScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList, 'SignUp'>>();
  const signUp = useAppStore((s) => s.signUp);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<
    Partial<Record<'fullName' | 'email' | 'password' | 'confirmPassword', string>>
  >({});
  const [busy, setBusy] = useState(false);

  const onSubmit = () => {
    setError(null);
    setFieldError({});
    setBusy(true);
    try {
      const result = signUp({ fullName, email, password, confirmPassword: confirm });
      if (!result.ok) {
        setError(result.error);
        if (result.field) setFieldError({ [result.field]: result.error });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen>
      <TopBar title="Sign up" onBackPress={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text style={styles.prototype}>Prototype: accounts are stored in memory on this device only (mock auth).</Text>
        {error && Object.keys(fieldError).length === 0 ? <Text style={styles.error}>{error}</Text> : null}
        <Field
          label="Full name"
          value={fullName}
          onChangeText={(t) => {
            setFullName(t);
            setFieldError((f) => ({ ...f, fullName: undefined }));
          }}
          error={fieldError.fullName}
        />
        <Field
          label="Email"
          value={email}
          onChangeText={(t) => {
            setEmail(t);
            setFieldError((f) => ({ ...f, email: undefined }));
          }}
          autoCapitalize="none"
          keyboardType="email-address"
          error={fieldError.email}
        />
        <Field
          label="Password"
          value={password}
          onChangeText={(t) => {
            setPassword(t);
            setFieldError((f) => ({ ...f, password: undefined }));
          }}
          secure
          error={fieldError.password}
        />
        <Field
          label="Confirm password"
          value={confirm}
          onChangeText={(t) => {
            setConfirm(t);
            setFieldError((f) => ({ ...f, confirmPassword: undefined }));
          }}
          secure
          error={fieldError.confirmPassword}
        />
        <Pressable style={[styles.primary, busy && styles.disabled]} onPress={onSubmit} disabled={busy}>
          {busy ? (
            <ActivityIndicator color={colors.background} />
          ) : (
            <Text style={styles.primaryLabel}>Create account</Text>
          )}
        </Pressable>
        <GoogleAuthEntry variant="outline" />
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
  error,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  secure?: boolean;
  autoCapitalize?: 'none' | 'words';
  keyboardType?: 'email-address' | 'default';
  error?: string;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, error ? styles.inputError : null]}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secure}
        autoCapitalize={autoCapitalize ?? 'words'}
        keyboardType={keyboardType}
        placeholderTextColor={colors.textMuted}
      />
      {error ? <Text style={styles.fieldErr}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, paddingBottom: 40, gap: 4 },
  prototype: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 12,
    lineHeight: 18,
  },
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
  inputError: { borderColor: colors.danger },
  fieldErr: { marginTop: 6, fontSize: 12, color: colors.danger },
  primary: {
    marginTop: 16,
    backgroundColor: colors.text,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  primaryLabel: { color: colors.background, fontWeight: '600', fontSize: 16 },
  disabled: { opacity: 0.55 },
  linkRow: { marginTop: 20, alignItems: 'center', paddingVertical: 8 },
  link: { fontSize: 14, color: colors.textSecondary, textDecorationLine: 'underline' },
});
