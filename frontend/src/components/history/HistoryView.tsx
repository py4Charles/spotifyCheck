import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card, PressableCard } from '@/components/Card';
import { CycleCard } from '@/components/CycleCard';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { Stat } from '@/components/Stat';
import { StatusPill } from '@/components/StatusPill';
import { dueStatus, dueStatusLabel } from '@/lib/dates';
import { formatDate, formatMoney } from '@/lib/format';
import { colors, radii, spacing } from '@/lib/theme';
import type { CycleSummary, DueStatus, DueWithCycle } from '@/types';

export type HistoryViewProps = {
  isOwner: boolean;
  currency: string;
  graceDays: number;
  summaries: CycleSummary[];
  myDues: DueWithCycle[];
  loading: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenCycle: (cycleId: string) => void;
};

export function HistoryView({
  isOwner,
  currency,
  graceDays,
  summaries,
  myDues,
  loading,
  refreshing,
  onRefresh,
  onOpenCycle,
}: HistoryViewProps) {
  const ownerTotals = useMemo(() => {
    const billedCents = summaries.reduce((sum, item) => sum + item.totalCents, 0);
    const paidCents = summaries.reduce((sum, item) => sum + item.paidCents, 0);
    const overdueCount = summaries.reduce((sum, item) => sum + item.overdueCount, 0);
    return {
      billedCents,
      paidCents,
      outstandingCents: billedCents - paidCents,
      overdueCount,
    };
  }, [summaries]);

  const memberTotals = useMemo(() => {
    let billedCents = 0;
    let paidCents = 0;
    let overdueCount = 0;
    for (const due of myDues) {
      billedCents += due.amount_cents;
      if (due.paid_at) paidCents += due.amount_cents;
      if (dueStatus(due, due.cycle, graceDays) === 'overdue') overdueCount += 1;
    }
    return {
      billedCents,
      paidCents,
      outstandingCents: billedCents - paidCents,
      overdueCount,
    };
  }, [graceDays, myDues]);

  const count = isOwner ? summaries.length : myDues.length;
  const empty = count === 0;
  const totals = isOwner ? ownerTotals : memberTotals;

  return (
    <Screen contentStyle={styles.content} refreshing={refreshing} onRefresh={onRefresh}>
      <PageHeader
        title="History"
        subtitle={isOwner ? 'Every billing cycle for your plan' : 'Your share in each cycle'}
      />

      {loading ? (
        <HistorySkeleton variant={isOwner ? 'owner' : 'member'} />
      ) : empty ? (
        <EmptyState
          icon="calendar-outline"
          title="No cycles yet"
          message={
            isOwner
              ? 'Start a billing cycle from the Home tab and it will show up here with what has been collected.'
              : 'Your shares show up here once the plan owner starts a billing cycle.'
          }
        />
      ) : (
        <>
          <Card tone="hero" style={styles.hero}>
            <View style={styles.heroTop}>
              <AppText variant="label" color={colors.textMuted}>
                {isOwner ? 'Collected so far' : 'Paid so far'}
              </AppText>
              {totals.overdueCount > 0 ? (
                <StatusPill status="overdue" label={`${totals.overdueCount} overdue`} />
              ) : (
                <Ionicons name="receipt-outline" size={18} color={colors.textMuted} />
              )}
            </View>

            <View style={styles.heroAmount}>
              <AppText
                variant="hero"
                color={
                  isOwner
                    ? colors.primary
                    : totals.paidCents > 0
                      ? colors.success
                      : colors.textMuted
                }
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.6}
              >
                {formatMoney(totals.paidCents, currency)}
              </AppText>
              <AppText variant="body" color={colors.textMuted}>
                of {formatMoney(totals.billedCents, currency)} billed across {count}{' '}
                {count === 1 ? 'cycle' : 'cycles'}
              </AppText>
            </View>

            <View style={styles.heroStats}>
              <Stat
                label={isOwner ? 'Still owed' : 'Still to pay'}
                value={
                  totals.outstandingCents > 0
                    ? formatMoney(totals.outstandingCents, currency)
                    : 'Nothing'
                }
                valueColor={
                  totals.outstandingCents === 0
                    ? colors.success
                    : totals.overdueCount > 0
                      ? colors.danger
                      : colors.text
                }
              />
              <Stat label="Cycles" value={String(count)} />
            </View>
          </Card>

          {isOwner ? (
            <>
              <SectionHeader title="All cycles" />
              <View style={styles.list}>
                {summaries.map((summary) => (
                  <CycleCard
                    key={summary.cycle.id}
                    summary={summary}
                    currency={currency}
                    onPress={() => onOpenCycle(summary.cycle.id)}
                  />
                ))}
              </View>
            </>
          ) : (
            <>
              <SectionHeader title="Your cycles" />
              <Card style={styles.memberList}>
                {myDues.map((due, index) => {
                  const status = dueStatus(due, due.cycle, graceDays);
                  return (
                    <MemberDueRow
                      key={due.id}
                      due={due}
                      status={status}
                      currency={currency}
                      graceDays={graceDays}
                      last={index === myDues.length - 1}
                      onPress={() => onOpenCycle(due.cycle.id)}
                    />
                  );
                })}
              </Card>
            </>
          )}
        </>
      )}
    </Screen>
  );
}

function MemberDueRow({
  due,
  status,
  currency,
  graceDays,
  last,
  onPress,
}: {
  due: DueWithCycle;
  status: DueStatus;
  currency: string;
  graceDays: number;
  last: boolean;
  onPress: () => void;
}) {
  const paid = status === 'paid';
  const markBackground = paid
    ? colors.successSoft
    : status === 'overdue'
      ? colors.dangerSoft
      : colors.surfaceElevated;
  const markColor = paid ? colors.success : status === 'overdue' ? colors.danger : colors.textMuted;

  return (
    <PressableCard
      padded={false}
      accessibilityLabel={`${due.cycle.label}, ${formatMoney(due.amount_cents, currency)}, ${dueStatusLabel(status, due.cycle, graceDays)}. Open cycle details.`}
      onPress={onPress}
      style={[styles.memberRow, !last && styles.divided]}
    >
      <View style={[styles.mark, { backgroundColor: markBackground }]}>
        <Ionicons name={paid ? 'checkmark' : 'time-outline'} size={18} color={markColor} />
      </View>
      <View style={styles.memberCopy}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {due.cycle.label}
        </AppText>
        <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
          {due.paid_at
            ? `Paid ${formatDate(due.paid_at)}`
            : `Due ${formatDate(due.cycle.due_date)}`}
        </AppText>
      </View>
      <View style={styles.memberRight}>
        <AppText variant="bodyStrong">{formatMoney(due.amount_cents, currency)}</AppText>
        {status !== 'paid' ? (
          <StatusPill status={status} label={dueStatusLabel(status, due.cycle, graceDays)} />
        ) : null}
      </View>
    </PressableCard>
  );
}

function HistorySkeleton({ variant }: { variant: 'owner' | 'member' }) {
  if (variant === 'member') {
    return (
      <Card
        style={styles.memberList}
        accessible
        accessibilityLabel="Loading history"
        accessibilityState={{ busy: true }}
      >
        {[0, 1, 2].map((row) => (
          <View key={row} style={[styles.skeletonRow, row < 2 && styles.divided]}>
            <View style={styles.skeletonCircle} />
            <View style={styles.skeletonCopy}>
              <View style={[styles.skeletonBar, { width: row === 1 ? 130 : 150, height: 14 }]} />
              <View style={[styles.skeletonBar, { width: 100, height: 11 }]} />
            </View>
            <View style={[styles.skeletonBar, { width: 64, height: 14 }]} />
          </View>
        ))}
      </Card>
    );
  }

  return (
    <View
      style={styles.list}
      accessible
      accessibilityLabel="Loading history"
      accessibilityState={{ busy: true }}
    >
      {[0, 1].map((card) => (
        <Card key={card} style={styles.skeletonCard}>
          <View style={styles.skeletonTop}>
            <View style={styles.skeletonCopy}>
              <View style={[styles.skeletonBar, { width: 150, height: 18 }]} />
              <View style={[styles.skeletonBar, { width: 110, height: 12 }]} />
            </View>
            <View style={styles.skeletonCircleSmall} />
          </View>
          <View style={[styles.skeletonBar, { height: 8 }]} />
          <View style={styles.skeletonBottom}>
            <View style={[styles.skeletonBar, { width: 120, height: 12 }]} />
            <View style={[styles.skeletonBar, { width: 70, height: 12 }]} />
          </View>
        </Card>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingTop: spacing.sm,
  },
  hero: {
    gap: spacing.lg,
    padding: spacing.xl,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  heroAmount: {
    gap: 2,
  },
  heroStats: {
    flexDirection: 'row',
    gap: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  list: {
    gap: spacing.md,
  },
  memberList: {
    padding: 0,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 0,
    backgroundColor: 'transparent',
  },
  divided: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  mark: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberCopy: {
    flex: 1,
    gap: 2,
  },
  memberRight: {
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  skeletonCard: {
    gap: spacing.md,
  },
  skeletonTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  skeletonCopy: {
    flex: 1,
    gap: spacing.sm,
  },
  skeletonCircle: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
  },
  skeletonCircleSmall: {
    width: 18,
    height: 18,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  skeletonBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skeletonBar: {
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
  },
});
