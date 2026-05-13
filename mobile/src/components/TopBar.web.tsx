import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

type Props = {
  title: string;
  subtitle?: string;
  onMenuPress?: () => void;
  onBackPress?: () => void;
  right?: ReactNode;
};

export function TopBar({ title, subtitle, onMenuPress, onBackPress, right }: Props) {
  return (
    <View style={styles.row}>
      {onBackPress ? (
        <Pressable onPress={onBackPress} hitSlop={12} style={styles.iconBtn}>
          <Text style={styles.glyph} accessibilityLabel="Back">
            ‹
          </Text>
        </Pressable>
      ) : null}
      <View style={styles.titleBlock}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
      </View>
      <View style={styles.right}>
        {right}
        {onMenuPress ? (
          <Pressable onPress={onMenuPress} hitSlop={12} style={styles.iconBtn}>
            <Text style={styles.menuGlyph} accessibilityLabel="Open menu">
              ≡
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: 8,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.text,
  },
  sub: {
    marginTop: 2,
    fontSize: 11,
    color: colors.textMuted,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconBtn: {
    padding: 4,
  },
  glyph: { fontSize: 28, lineHeight: 32, color: colors.text, fontWeight: '300' },
  menuGlyph: { fontSize: 22, lineHeight: 26, color: colors.text, fontWeight: '600' },
});
