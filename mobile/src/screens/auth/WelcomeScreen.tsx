import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppScreen } from '../../components/AppScreen';
import type { AuthStackParamList } from '../../navigation/types';
import { useAppStore } from '../../stores/useAppStore';
import { colors } from '../../theme/colors';

export function WelcomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList, 'Welcome'>>();
  const logInWithGoogle = useAppStore((s) => s.logInWithGoogle);
  const [googleBusy, setGoogleBusy] = useState(false);

  const onGoogle = () => {
    setGoogleBusy(true);
    void logInWithGoogle().finally(() => setGoogleBusy(false));
  };

  return (
    <AppScreen>
      <View style={styles.center}>
        <Text style={styles.title}>Aurva</Text>
        <Text style={styles.tagline}>Talk to your life. Aurva listens, remembers, and acts.</Text>
        <View style={styles.actions}>
          <Pressable style={styles.primary} onPress={() => navigation.navigate('SignUp')}>
            <Text style={styles.primaryLabel}>Sign up</Text>
          </Pressable>
          <Pressable style={styles.secondary} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.secondaryLabel}>Log in</Text>
          </Pressable>
          <Pressable
            style={[styles.secondary, googleBusy && styles.disabled]}
            onPress={onGoogle}
            disabled={googleBusy}
          >
            {googleBusy ? (
              <ActivityIndicator color={colors.text} />
            ) : (
              <Text style={styles.secondaryLabel}>Continue with Google</Text>
            )}
          </Pressable>
        </View>
        <Text style={styles.hint}>Mock authentication — no data sent to Google yet.</Text>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingBottom: 48,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 12,
  },
  tagline: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 40,
  },
  actions: { gap: 12 },
  primary: {
    backgroundColor: colors.text,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryLabel: { color: colors.background, fontSize: 16, fontWeight: '600' },
  secondary: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.text,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  secondaryLabel: { color: colors.text, fontSize: 16, fontWeight: '600' },
  disabled: { opacity: 0.55 },
  hint: { marginTop: 20, fontSize: 12, color: colors.textMuted, textAlign: 'center', lineHeight: 18 },
});
