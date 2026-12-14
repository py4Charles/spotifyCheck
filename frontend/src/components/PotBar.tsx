import { StyleSheet, View } from 'react-native';

import { colors } from '@/lib/theme';

import type { DueStatus } from '@/types';

type PotBarProps = {
  /** One entry per member share in the cycle, in display order. */
  segments: DueStatus[];
  height?: number;
};

const FILL: Record<DueStatus, string> = {
  paid: colors.success,
  overdue: colors.danger,
  unpaid: colors.unpaidSoft,
};

/**
 * The cycle's pot: one segment per share, filled as people pay.
 * Paid shares sort first so the bar reads as filling up from the left.
 */
export function PotBar({ segments, height = 10 }: PotBarProps) {
  const ordered = [...segments].sort((a, b) => ORDER[a] - ORDER[b]);
  const paid = segments.filter((status) => status === 'paid').length;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`${paid} of ${segments.length} shares paid`}
      style={[styles.row, { height }]}
    >
      {ordered.length === 0 ? (
        <View style={[styles.segment, { backgroundColor: colors.unpaidSoft }]} />
      ) : (
        ordered.map((status, index) => (
          <View key={index} style={[styles.segment, { backgroundColor: FILL[status] }]} />
        ))
      )}
    </View>
  );
}

const ORDER: Record<DueStatus, number> = { paid: 0, overdue: 1, unpaid: 2 };

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 4,
  },
  segment: {
    flex: 1,
    borderRadius: 4,
  },
});

/** Segments for a cycle summary. `unpaidCount` includes overdue shares. */
export function summarySegments(summary: {
  paidCount: number;
  unpaidCount: number;
  overdueCount: number;
}): DueStatus[] {
  const pending = Math.max(0, summary.unpaidCount - summary.overdueCount);
  return [
    ...Array<DueStatus>(summary.paidCount).fill('paid'),
    ...Array<DueStatus>(summary.overdueCount).fill('overdue'),
    ...Array<DueStatus>(pending).fill('unpaid'),
  ];
}
