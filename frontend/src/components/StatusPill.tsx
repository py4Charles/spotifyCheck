import { StyleSheet, View } from 'react-native';

import { colors, radii, spacing } from '@/lib/theme';

import type { DueStatus } from '@/types';

import { AppText } from './AppText';

type StatusPillProps = {
  status: DueStatus;
  label?: string;
};

const DEFAULT_LABEL: Record<DueStatus, string> = {
  paid: 'Paid',
  unpaid: 'Unpaid',
  overdue: 'Overdue',
};

export function StatusPill({ status, label }: StatusPillProps) {
  const palette = PALETTE[status];
  return (
    <View style={[styles.pill, { backgroundColor: palette.background }]}>
      <View style={[styles.dot, { backgroundColor: palette.text }]} />
      <AppText variant="label" color={palette.text}>
        {label ?? DEFAULT_LABEL[status]}
      </AppText>
    </View>
  );
}

const PALETTE: Record<DueStatus, { background: string; text: string }> = {
  paid: { background: colors.successSoft, text: colors.success },
  overdue: { background: colors.dangerSoft, text: colors.danger },
  unpaid: { background: colors.unpaidSoft, text: colors.textMuted },
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
