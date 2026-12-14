import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { DetailRow } from '@/components/DetailRow';
import { DueRow } from '@/components/DueRow';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { LoadingScreen } from '@/components/LoadingScreen';
import { PageHeader } from '@/components/PageHeader';
import { Notice } from '@/components/Notice';
import { PotBar } from '@/components/PotBar';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { Stat } from '@/components/Stat';
import { StatusPill } from '@/components/StatusPill';
import { useCycle, useCycleDues, useMembers, useViewer } from '@/hooks/useAppData';
import { useRecordPayment } from '@/hooks/useMutations';
import { dueStatus, dueStatusLabel } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { formatDate, formatMoney } from '@/lib/format';
import { summarizeCycles } from '@/lib/summaries';
import { colors, spacing } from '@/lib/theme';

export default function CycleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const viewerQuery = useViewer();
  const viewer = viewerQuery.data;
  const isOwner = viewer?.role === 'owner';
  const group = viewer?.group;

  const cycleQuery = useCycle(id);
  const duesQuery = useCycleDues(id);
  const membersQuery = useMembers(isOwner ? group?.id : null, true);
  const paymentMutation = useRecordPayment(group?.id ?? '');
  const [pendingDueId, setPendingDueId] = useState<string | null>(null);

  const membersById = useMemo(
    () => new Map((membersQuery.data ?? []).map((member) => [member.id, member])),
    [membersQuery.data],
  );

  const cycle = cycleQuery.data;
  const dues = useMemo(() => duesQuery.data ?? [], [duesQuery.data]);
  const summary = useMemo(() => {
    if (!cycle || !group) return null;
    return summarizeCycles([cycle], dues, group)[0] ?? null;
  }, [cycle, dues, group]);

  if (viewerQuery.isLoading && !viewer) {
    return <LoadingScreen label="Loading cycle…" />;
  }

  if (!viewer || !group) return null;

  if (cycleQuery.isError && !cycle) {
    return (
      <ErrorState
        message={errorMessage(cycleQuery.error)}
        onRetry={() => void cycleQuery.refetch()}
      />
    );
  }

  if (!cycle) {
    return <LoadingScreen label="Loading cycle…" />;
  }

  const myDue = dues.find((due) => due.member_id === viewer.id);
  const refreshing = cycleQuery.isRefetching || duesQuery.isRefetching || membersQuery.isRefetching;

  function refresh() {
    void cycleQuery.refetch();
    void duesQuery.refetch();
    void membersQuery.refetch();
  }

  async function togglePaid(dueId: string, paid: boolean) {
    setPendingDueId(dueId);
    try {
      await paymentMutation.mutateAsync({ dueId, paid });
    } catch (caught) {
      Alert.alert('Could not update payment', errorMessage(caught));
    } finally {
      setPendingDueId(null);
    }
  }

  const segments = dues.map((due) => dueStatus(due, cycle, group.grace_days));
  const percent =
    summary && summary.totalCents > 0 ? Math.round((summary.paidCents / summary.totalCents) * 100) : 0;
  const myStatus = myDue ? dueStatus(myDue, cycle, group.grace_days) : null;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <PageHeader
        title={cycle.label}
        subtitle={`${formatDate(cycle.period_start, 'd MMM')} to ${formatDate(cycle.period_end, 'd MMM yyyy')}`}
        showBack
      />

      {isOwner && summary ? (
        <>
          <Card tone="hero" style={styles.hero}>
            <View style={styles.heroAmount}>
              <AppText
                variant="hero"
                color={colors.primary}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.6}
              >
                {formatMoney(summary.paidCents, group.currency)}
              </AppText>
              <AppText variant="body" color={colors.textMuted}>
                collected of {formatMoney(summary.totalCents, group.currency)}, {percent}%
              </AppText>
            </View>
            <PotBar segments={segments} height={12} />
            <View style={styles.stats}>
              <Stat label="Paid" value={String(summary.paidCount)} valueColor={colors.success} />
              <Stat
                label="Still to pay"
                value={String(summary.unpaidCount - summary.overdueCount)}
              />
              <Stat
                label="Overdue"
                value={String(summary.overdueCount)}
                valueColor={summary.overdueCount > 0 ? colors.danger : colors.text}
              />
            </View>
          </Card>

          <SectionHeader title="Payments" />
          <Card style={styles.list}>
            {dues.length === 0 ? (
              <AppText variant="body" color={colors.textMuted} style={styles.listEmpty}>
                This cycle has no payment records.
              </AppText>
            ) : (
              dues.map((due, index) => {
                const member = membersById.get(due.member_id);
                if (!member) return null;
                return (
                  <DueRow
                    key={due.id}
                    member={member}
                    due={due}
                    cycle={cycle}
                    graceDays={group.grace_days}
                    currency={group.currency}
                    isOwner
                    loading={pendingDueId === due.id}
                    last={index === dues.length - 1}
                    onToggle={
                      member.role === 'owner'
                        ? undefined
                        : (paid) => void togglePaid(due.id, paid)
                    }
                  />
                );
              })
            )}
          </Card>

          <SectionHeader title="Details" />
          <Card style={styles.details}>
            <DetailRow label="Cycle total" value={formatMoney(cycle.total_cents, group.currency)} />
            <DetailRow label="Each share" value={formatMoney(cycle.share_cents, group.currency)} />
            <DetailRow label="Split between" value={`${cycle.member_count} people`} />
            <DetailRow label="Due date" value={formatDate(cycle.due_date)} />
            <DetailRow label="Grace period" value={`${group.grace_days} days`} last />
          </Card>
        </>
      ) : myDue && myStatus ? (
        <>
          <Card tone="hero" style={styles.hero}>
            <View style={styles.heroTop}>
              <AppText variant="bodyStrong" color={colors.textMuted}>
                Your share
              </AppText>
              <StatusPill
                status={myStatus}
                label={dueStatusLabel(myStatus, cycle, group.grace_days)}
              />
            </View>
            <AppText
              variant="hero"
              color={myStatus === 'paid' ? colors.success : colors.primary}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.6}
            >
              {formatMoney(myDue.amount_cents, group.currency)}
            </AppText>
            {myDue.paid_at ? (
              <Notice
                tone="success"
                icon="checkmark-circle"
                message={`Recorded as paid on ${formatDate(myDue.paid_at)}.`}
              />
            ) : (
              <Notice
                icon="information-circle-outline"
                message="The plan owner records payments. Contact them if this looks wrong."
                style={styles.heroNotice}
              />
            )}
          </Card>

          <Card style={styles.details}>
            <DetailRow label="Due date" value={formatDate(cycle.due_date)} />
            <DetailRow label="Cycle total" value={formatMoney(cycle.total_cents, group.currency)} />
            <DetailRow label="Split between" value={`${cycle.member_count} people`} />
            <DetailRow label="Grace period" value={`${group.grace_days} days`} last />
          </Card>
        </>
      ) : (
        <EmptyState
          icon="receipt-outline"
          title="No share for this cycle"
          message="You don’t have a payment record for this cycle."
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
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
  heroNotice: {
    backgroundColor: colors.surface,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  list: {
    paddingVertical: spacing.xs,
  },
  listEmpty: {
    paddingVertical: spacing.md,
  },
  details: {
    paddingVertical: spacing.xs,
  },
});
