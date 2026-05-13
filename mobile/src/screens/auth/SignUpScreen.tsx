import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppScreen } from '../../components/AppScreen';
import { AuthCard } from '../../components/AuthCard';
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
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<
    Partial<Record<'fullName' | 'email' | 'password' | 'confirmPassword', string>>
  >({});
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    setError(null);
    setFieldError({});
    setBusy(true);
    try {
      const result = await signUp({ fullName, email, password, confirmPassword: confirm });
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
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <AuthCard>
          <Text style={styles.heading}>Create your account</Text>
          <Text style={styles.sub}>Start capturing meetings and building your memory.</Text>

          <GoogleAuthEntry variant="outline" />

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerLabel}>or with email</Text>
            <View style={styles.dividerLine} />
          </View>

          {error && Object.keys(fieldError).length === 0 ? (
            <Text style={styles.error}>{error}</Text>
          ) : null}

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

          <View style={styles.field}>
            <View style={styles.fieldHeader}>
              <Text style={styles.label}>Password</Text>
              <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={6}>
                <Text style={styles.toggle}>{showPassword ? 'Hide' : 'Show'}</Text>
              </Pressable>
            </View>
            <TextInput
              style={[styles.input, fieldError.password ? styles.inputError : null]}
              value={password}
              onChangeText={(t) => {
                setPassword(t);
                setFieldError((f) => ({ ...f, password: undefined }));
              }}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              placeholderTextColor={colors.textMuted}
            />
            {fieldError.password ? <Text style={styles.fieldErr}>{fieldError.password}</Text> : null}
          </View>

          <Field
            label="Confirm password"
            value={confirm}
            onChangeText={(t) => {
              setConfirm(t);
              setFieldError((f) => ({ ...f, confirmPassword: undefined }));
            }}
            secure={!showPassword}
            autoCapitalize="none"
            error={fieldError.confirmPassword}
          />

          <Pressable
            style={[styles.primary, busy && styles.disabled]}
            onPress={() => void onSubmit()}
            disabled={busy}
          >
            {busy ? (
              <ActivityIndicator color={colors.background} />
            ) : (
              <Text style={styles.primaryLabel}>Create account</Text>
            )}
          </Pressable>

          <View style={styles.footerLine}>
            <Text style={styles.linkMuted}>Already have an account? </Text>
            <Pressable onPress={() => navigation.navigate('Login')}>
              <Text style={styles.link}>Log in</Text>
            </Pressable>
          </View>
        </AuthCard>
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
  scroll: { flexGrow: 1 },
  heading: { fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: 4 },
  sub: { fontSize: 14, color: colors.textSecondary, marginBottom: 20, lineHeight: 21 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 20 },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  dividerLabel: {
    fontSize: 11,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  error: { color: colors.danger, fontSize: 14, marginBottom: 12, lineHeight: 20 },
  field: { marginBottom: 14 },
  fieldHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 6,
  },
  label: { fontSize: 12, fontWeight: '600', color: colors.textMuted, marginBottom: 6 },
  toggle: { fontSize: 12, fontWeight: '600', color: colors.text },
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
    marginTop: 8,
    backgroundColor: colors.text,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  primaryLabel: { color: colors.background, fontWeight: '600', fontSize: 16 },
  disabled: { opacity: 0.55 },
  footerLine: {
    marginTop: 18,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'baseline',
  },
  link: { fontSize: 14, color: colors.text, fontWeight: '600' },
  linkMuted: { fontSize: 13, color: colors.textMuted },
});
