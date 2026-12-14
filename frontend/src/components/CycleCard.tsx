import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { formatDate, formatMoney } from '@/lib/format';
import { colors, spacing } from '@/lib/theme';

import type { CycleSummary } from '@/types';

import { AppText } from './AppText';
import { Badge } from './Badge';
import { PressableCard } from './Card';
import { PotBar, summarySegments } from './PotBar';

type CycleCardProps = {
  summary: CycleSummary;
  currency: string;
  onPress: () => void;
};

export function CycleCard({ summary, currency, onPress }: CycleCardProps) {
  const { cycle } = summary;
  const isOpen = cycle.status === 'open';
  const outstanding = summary.unpaidCount;

  return (
    <PressableCard
      onPress={onPress}
      accessibilityLabel={`${cycle.label}, ${summary.paidCount} of ${summary.paidCount + summary.unpaidCount} paid`}
      style={styles.card}
    >
      <View style={styles.top}>
        <View style={styles.copy}>
          <View style={styles.titleRow}>
            <AppText variant="heading" numberOfLines={1} style={styles.title}>
              {cycle.label}
            </AppText>
            {!isOpen ? <Badge label="Closed" /> : null}
          </View>
          <AppText variant="caption" color={colors.textMuted}>
            Due {formatDate(cycle.due_date, 'd MMM yyyy')}
          </AppText>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
      </View>

      <PotBar segments={summarySegments(summary)} height={8} />

      <View style={styles.bottom}>
        <AppText variant="caption" color={colors.textMuted}>
          <AppText variant="caption" color={colors.text}>
            {formatMoney(summary.paidCents, currency)}
          </AppText>{' '}
          of {formatMoney(summary.totalCents, currency)}
        </AppText>
        <AppText
          variant="caption"
          color={summary.overdueCount > 0 ? colors.danger : outstanding > 0 ? colors.textMuted : colors.success}
        >
          {summary.overdueCount > 0
            ? `${summary.overdueCount} overdue`
            : outstanding > 0
              ? `${outstanding} to go`
              : 'Everyone paid'}
        </AppText>
      </View>
    </PressableCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    flexShrink: 1,
  },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
});
