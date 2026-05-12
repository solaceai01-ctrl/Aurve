import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import type { PendingConfirmation } from '../types';

type Props = {
  item: PendingConfirmation;
  onConfirm: () => void | Promise<void>;
  onEdit: () => void;
  onIgnore: () => void;
  /** Shown under detail when cloud sync is not available (e.g. Google). */
  syncFootnote?: string;
};

export function ConfirmationCard({ item, onConfirm, onEdit, onIgnore, syncFootnote }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{item.title}</Text>
      <Text style={styles.detail}>{item.detail}</Text>
      {syncFootnote ? <Text style={styles.footnote}>{syncFootnote}</Text> : null}
      <View style={styles.actions}>
        <Pressable onPress={() => void onConfirm()} style={[styles.btn, styles.primary]}>
          <Text style={styles.primaryLabel}>Confirm</Text>
        </Pressable>
        <Pressable onPress={onEdit} style={[styles.btn, styles.secondary]}>
          <Text style={styles.secondaryLabel}>Edit</Text>
        </Pressable>
        <Pressable onPress={onIgnore} style={[styles.btn, styles.ghost]}>
          <Text style={styles.ghostLabel}>Ignore</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    backgroundColor: colors.background,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  detail: {
    marginTop: 6,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  footnote: {
    marginTop: 8,
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 17,
    fontStyle: 'italic',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  btn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  primary: { backgroundColor: colors.text },
  primaryLabel: { color: colors.background, fontWeight: '600', fontSize: 13 },
  secondary: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.text,
  },
  secondaryLabel: { color: colors.text, fontWeight: '600', fontSize: 13 },
  ghost: {},
  ghostLabel: { color: colors.textMuted, fontWeight: '500', fontSize: 13 },
});
