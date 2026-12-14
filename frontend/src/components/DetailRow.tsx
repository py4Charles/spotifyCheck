import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/lib/theme';

import { AppText } from './AppText';

type DetailRowProps = {
  label: string;
  value: string;
  valueColor?: string;
  /** Hide the hairline under the last row of a group. */
  last?: boolean;
};

export function DetailRow({ label, value, valueColor = colors.text, last = false }: DetailRowProps) {
  return (
    <View style={[styles.row, !last && styles.divided]}>
      <AppText variant="body" color={colors.textMuted}>
        {label}
      </AppText>
      <AppText variant="bodyStrong" color={valueColor} style={styles.value}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  divided: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  value: {
    flexShrink: 1,
    textAlign: 'right',
  },
});
