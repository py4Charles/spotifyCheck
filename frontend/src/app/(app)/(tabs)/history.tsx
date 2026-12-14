import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card, PressableCard } from '@/components/Card';
import { PageHeader } from '@/components/PageHeader';
import { CycleCard } from '@/components/CycleCard';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { StatusPill } from '@/components/StatusPill';
import { useMyDues, useOwnerCycleSummaries, useViewer } from '@/hooks/useAppData';
import { dueStatus, dueStatusLabel } from '@/lib/dates';
import { formatDate, formatMoney } from '@/lib/format';
import { summarizeCycles } from '@/lib/summaries';
import { colors, radii, spacing } from '@/lib/theme';

export default function HistoryScreen() {
  const viewerQuery = useViewer();
  const viewer = viewerQuery.data;
  const isOwner = viewer?.role === 'owner';
  const group = viewer?.group;

  const ownerSummaries = useOwnerCycleSummaries(isOwner ? group?.id : null);
  const myDuesQuery = useMyDues(!isOwner ? viewer?.id : null);

  const summaries = useMemo(() => {
    if (!isOwner || !group) return [];
    return summarizeCycles(
      ownerSummaries.cyclesQuery.data ?? [],
      ownerSummaries.duesQuery.data ?? [],
      group,
    );
  }, [group, isOwner, ownerSummaries.cyclesQuery.data, ownerSummaries.duesQuery.data]);

  const myDues = useMemo(
    () =>
      [...(myDuesQuery.data ?? [])].sort((a, b) =>
        b.cycle.period_start.localeCompare(a.cycle.period_start),
      ),
    [myDuesQuery.data],
  );

  if (!viewer || !group) return null;

  const loading = isOwner
    ? ownerSummaries.cyclesQuery.isLoading ||
      (ownerSummaries.cycleIds.length > 0 && ownerSummaries.duesQuery.isLoading)
    : myDuesQuery.isLoading;

  const refreshing = isOwner
    ? ownerSummaries.cyclesQuery.isRefetching || ownerSummaries.duesQuery.isRefetching
    : myDuesQuery.isRefetching;

  function refresh() {
    if (isOwner) {
      void ownerSummaries.cyclesQuery.refetch();
      void ownerSummaries.duesQuery.refetch();
    } else {
      void myDuesQuery.refetch();
    }
  }

  const empty = isOwner ? summaries.length === 0 : myDues.length === 0;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <PageHeader
        title="History"
        subtitle={isOwner ? 'Every billing cycle for your plan' : 'Your share in each cycle'}
      />

      {loading ? (
        <Card>
          <AppText variant="body" color={colors.textMuted}>
            Loading history…
          </AppText>
        </Card>
      ) : empty ? (
        <EmptyState
          icon="calendar-outline"
          title="No cycles yet"
          message={
            isOwner
              ? 'Each billing cycle you start shows up here with how much has been collected.'
              : 'Your shares show up here once the plan owner starts a billing cycle.'
          }
        />
      ) : isOwner ? (
        <View style={styles.list}>
          {summaries.map((summary) => (
            <CycleCard
              key={summary.cycle.id}
              summary={summary}
              currency={group.currency}
              onPress={() =>
                router.push({ pathname: '/cycle/[id]', params: { id: summary.cycle.id } })
              }
            />
          ))}
        </View>
      ) : (
        <Card style={styles.memberList}>
          {myDues.map((due, index) => {
            const status = dueStatus(due, due.cycle, group.grace_days);
            return (
              <PressableCard
                key={due.id}
                padded={false}
                accessibilityLabel={`${due.cycle.label}, ${formatMoney(due.amount_cents, group.currency)}, ${dueStatusLabel(status, due.cycle, group.grace_days)}`}
                onPress={() =>
                  router.push({ pathname: '/cycle/[id]', params: { id: due.cycle.id } })
                }
                style={[styles.memberRow, index < myDues.length - 1 && styles.divided]}
              >
                <View
                  style={[
                    styles.mark,
                    { backgroundColor: status === 'paid' ? colors.successSoft : colors.surfaceElevated },
                  ]}
                >
                  <Ionicons
                    name={status === 'paid' ? 'checkmark' : 'time-outline'}
                    size={18}
                    color={
                      status === 'paid'
                        ? colors.success
                        : status === 'overdue'
                          ? colors.danger
                          : colors.textMuted
                    }
                  />
                </View>
                <View style={styles.memberCopy}>
                  <AppText variant="bodyStrong">{due.cycle.label}</AppText>
                  <AppText variant="caption" color={colors.textMuted}>
                    {due.paid_at
                      ? `Paid ${formatDate(due.paid_at)}`
                      : `Due ${formatDate(due.cycle.due_date)}`}
                  </AppText>
                </View>
                <View style={styles.memberRight}>
                  <AppText variant="bodyStrong">
                    {formatMoney(due.amount_cents, group.currency)}
                  </AppText>
                  {status !== 'paid' ? (
                    <StatusPill
                      status={status}
                      label={dueStatusLabel(status, due.cycle, group.grace_days)}
                    />
                  ) : null}
                </View>
              </PressableCard>
            );
          })}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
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
});
