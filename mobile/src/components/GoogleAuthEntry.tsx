import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppStore } from '../stores/useAppStore';
import { colors } from '../theme/colors';

type Variant = 'primary' | 'outline';

type Props = {
  label?: string;
  variant?: Variant;
};

/**
 * Prototype: simulated Google sign-in (local only). Real OAuth is planned in
 * `docs/GOOGLE-INTEGRATION-PLAN.md` — not enabled in this product phase.
 */
export function GoogleAuthEntry({ label, variant }: Props) {
  const logInWithGoogle = useAppStore((s) => s.logInWithGoogle);
  const [busy, setBusy] = useState(false);
  const v = variant ?? 'outline';
  const btnStyle = v === 'primary' ? styles.primary : styles.secondary;
  const labelStyle = v === 'primary' ? styles.primaryLabel : styles.secondaryLabel;

  const onPress = () => {
    setBusy(true);
    void logInWithGoogle().finally(() => setBusy(false));
  };

  return (
    <View>
      <Pressable style={[btnStyle, busy && styles.disabled]} onPress={onPress} disabled={busy}>
        {busy ? (
          <ActivityIndicator color={v === 'primary' ? colors.background : colors.text} />
        ) : (
          <Text style={labelStyle}>{label ?? 'Continue with Google'}</Text>
        )}
      </Pressable>
      {__DEV__ ? (
        <Text style={styles.devNote}>Mock auth for prototype — Google sign-in is simulated on this device.</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  primary: {
    backgroundColor: colors.text,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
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
  devNote: {
    marginTop: 8,
    fontSize: 11,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 16,
  },
});
