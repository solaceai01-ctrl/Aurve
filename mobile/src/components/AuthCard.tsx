import { PropsWithChildren } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { colors } from '../theme/colors';

/**
 * Centered, card-style container used by Login / SignUp on web. On narrow
 * screens it collapses to a plain padded view (mobile-friendly).
 */
export function AuthCard({ children }: PropsWithChildren) {
  const { width } = useWindowDimensions();
  const isWide = width >= 600;

  return (
    <View style={[styles.outer, isWide && styles.outerWide]}>
      <View style={[styles.card, isWide && styles.cardWide]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
  },
  outerWide: {
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 40,
    alignItems: 'center',
  },
  card: {
    width: '100%',
  },
  cardWide: {
    maxWidth: 420,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 28,
    backgroundColor: colors.background,
  },
});
