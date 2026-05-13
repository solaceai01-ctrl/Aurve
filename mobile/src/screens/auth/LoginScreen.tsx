import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppScreen } from '../../components/AppScreen';
import { GoogleAuthEntry } from '../../components/GoogleAuthEntry';
import { TopBar } from '../../components/TopBar';
import type { AuthStackParamList } from '../../navigation/types';
import { useAppStore } from '../../stores/useAppStore';
import { colors } from '../../theme/colors';

export function LoginScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList, 'Login'>>();
  const logIn = useAppStore((s) => s.logIn);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<{ email?: string; password?: string }>({});
  const [busy, setBusy] = useState(false);

  const onSubmit = () => {
    setError(null);
    setFieldError({});
    setBusy(true);
    try {
      const result = logIn(email, password);
      if (!result.ok) {
        setError(result.error);
        if (result.field === 'email') setFieldError({ email: result.error });
        if (result.field === 'password') setFieldError({ password: result.error });
      }
    } finally {
      setBusy(false);
    }
  };

  const onForgot = () => {
    Alert.alert('Forgot password?', 'Coming soon. Aurva will use a secure email reset flow when backend auth is connected.');
  };

  return (
    <AppScreen>
      <TopBar title="Log in" onBackPress={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text style={styles.prototype}>Prototype: email and password stay on this device only (mock auth).</Text>
        {error && !fieldError.email && !fieldError.password ? <Text style={styles.error}>{error}</Text> : null}
        <Field
          label="Email"
          value={email}
          onChangeText={(t) => {
            setEmail(t);
            setFieldError((f) => ({ ...f, email: undefined }));
          }}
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
        <Pressable style={[styles.primary, busy && styles.disabled]} onPress={onSubmit} disabled={busy}>
          {busy ? (
            <ActivityIndicator color={colors.background} />
          ) : (
            <Text style={styles.primaryLabel}>Log in</Text>
          )}
        </Pressable>
        <GoogleAuthEntry variant="outline" />
        <Pressable style={styles.linkRow} onPress={() => navigation.navigate('SignUp')}>
          <Text style={styles.link}>New to Aurva? Sign up</Text>
        </Pressable>
        <Pressable style={styles.linkRow} onPress={onForgot}>
          <Text style={styles.linkMuted}>Forgot password?</Text>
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
  error,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  secure?: boolean;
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
        autoCapitalize="none"
        keyboardType={secure ? 'default' : 'email-address'}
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
  linkRow: { marginTop: 12, alignItems: 'center', paddingVertical: 8 },
  link: { fontSize: 14, color: colors.textSecondary, textDecorationLine: 'underline' },
  linkMuted: { fontSize: 13, color: colors.textMuted, textDecorationLine: 'underline' },
});
