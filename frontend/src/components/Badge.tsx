import { StyleSheet, View } from 'react-native';

import { colors, radii, spacing } from '@/lib/theme';

import { AppText } from './AppText';

type BadgeProps = {
  label: string;
  tone?: 'gold' | 'mint' | 'neutral';
};

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  const palette = PALETTE[tone];
  return (
    <View style={[styles.badge, { backgroundColor: palette.background }]}>
      <AppText variant="label" color={palette.text}>
        {label}
      </AppText>
    </View>
  );
}

const PALETTE = {
  gold: { background: colors.primarySoft, text: colors.primary },
  mint: { background: colors.successSoft, text: colors.success },
  neutral: { background: colors.unpaidSoft, text: colors.textMuted },
};

const styles = StyleSheet.create({
  badge: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
});
