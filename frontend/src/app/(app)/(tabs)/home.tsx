import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card, PressableCard } from '@/components/Card';
import { DueRow } from '@/components/DueRow';
import { EmptyState } from '@/components/EmptyState';
import { LoadingScreen } from '@/components/LoadingScreen';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';
import { PotBar } from '@/components/PotBar';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { Stat } from '@/components/Stat';
import { StatusPill } from '@/components/StatusPill';
import { useMembers, useMyDues, useOwnerCycleSummaries, useViewer } from '@/hooks/useAppData';
import { useRecordPayment } from '@/hooks/useMutations';
import { dueStatus, dueStatusLabel } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { formatDate, formatMoney } from '@/lib/format';
import { summarizeCycles } from '@/lib/summaries';
import { colors, radii, spacing } from '@/lib/theme';
import type { BillingCycle, Due, CycleSummary, DueStatus, Group } from '@/types';

export default function HomeScreen() {
  const viewerQuery = useViewer();
  const viewer = viewerQuery.data;
  const isOwner = viewer?.role === 'owner';
  const group = viewer?.group;

  const membersQuery = useMembers(isOwner ? group?.id : null, true);
  const cyclesQuery = useOwnerCycleSummaries(isOwner ? group?.id : null);
  const myDuesQuery = useMyDues(!isOwner ? viewer?.id : null);
  const paymentMutation = useRecordPayment(group?.id ?? '');
  const [pendingDueId, setPendingDueId] = useState<string | null>(null);

  const membersById = useMemo(() => {
    const map = new Map((membersQuery.data ?? []).map((member) => [member.id, member]));
    return map;
  }, [membersQuery.data]);

  const activeMembers = useMemo(
    () => (membersQuery.data ?? []).filter((member) => member.status === 'active'),
    [membersQuery.data],
  );

  const currentCycle = cyclesQuery.cyclesQuery.data?.[0];
  const currentSummary = useMemo(() => {
    if (!currentCycle || !group) return null;
    const dues = (cyclesQuery.duesQuery.data ?? []).filter(
      (due) => due.cycle_id === currentCycle.id,
    );
    return summarizeCycles([currentCycle], dues, group)[0] ?? null;
  }, [currentCycle, cyclesQuery.duesQuery.data, group]);

  const currentDues = useMemo(() => {
    if (!currentCycle) return [];
    return (cyclesQuery.duesQuery.data ?? [])
      .filter((due) => due.cycle_id === currentCycle.id)
      .sort((a, b) => {
        if (Boolean(a.paid_at) !== Boolean(b.paid_at)) return a.paid_at ? 1 : -1;
        return a.created_at.localeCompare(b.created_at);
      });
  }, [currentCycle, cyclesQuery.duesQuery.data]);

  const myDues = useMemo(
    () =>
      [...(myDuesQuery.data ?? [])].sort((a, b) =>
        b.cycle.period_start.localeCompare(a.cycle.period_start),
      ),
    [myDuesQuery.data],
  );

  if (viewerQuery.isLoading && !viewer) {
    return <LoadingScreen label="Loading your plan…" />;
  }

  if (!viewer || !group) {
    return null;
  }

  const refreshing =
    viewerQuery.isRefetching ||
    membersQuery.isRefetching ||
    cyclesQuery.cyclesQuery.isRefetching ||
    cyclesQuery.duesQuery.isRefetching ||
    myDuesQuery.isRefetching;

  function refresh() {
    void viewerQuery.refetch();
    void membersQuery.refetch();
    void cyclesQuery.cyclesQuery.refetch();
    void cyclesQuery.duesQuery.refetch();
    void myDuesQuery.refetch();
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

  const firstName = viewer.display_name.split(' ')[0] || 'there';
  const splitWays = isOwner ? activeMembers.length : 0;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      {isOwner ? (
        <>
          <PageHeader
            title={group.name}
            subtitle={
              splitWays > 0
                ? `${formatMoney(group.plan_cost_cents, group.currency)} a month, split ${splitWays} ways`
                : `${formatMoney(group.plan_cost_cents, group.currency)} a month`
            }
          />

          {cyclesQuery.cyclesQuery.isLoading ? (
            <Card tone="hero" style={styles.placeholder}>
              <AppText variant="body" color={colors.textMuted}>
                Loading this cycle…
              </AppText>
            </Card>
          ) : currentSummary && currentCycle ? (
            <PotCard
              cycle={currentCycle}
              summary={currentSummary}
              dues={currentDues}
              group={group}
            />
          ) : (
            <EmptyState
              icon="calendar-outline"
              title="No billing cycle yet"
              message={
                activeMembers.length > 0
                  ? 'Start this month’s cycle to split the plan cost across your members.'
                  : 'Add the people on your plan first, then start a billing cycle.'
              }
              actionLabel={activeMembers.length > 0 ? 'Start a cycle' : 'Add members'}
              onAction={() => router.push(activeMembers.length > 0 ? '/cycle/new' : '/members')}
            />
          )}

          {currentCycle && currentDues.length > 0 ? (
            <>
              <SectionHeader
                title="Who’s paid"
                actionLabel="Cycle details"
                onAction={() =>
                  router.push({ pathname: '/cycle/[id]', params: { id: currentCycle.id } })
                }
              />
              <Card style={styles.list}>
                {currentDues.map((due, index) => {
                  const member = membersById.get(due.member_id);
                  if (!member) return null;
                  return (
                    <DueRow
                      key={due.id}
                      member={member}
                      due={due}
                      cycle={currentCycle}
                      graceDays={group.grace_days}
                      currency={group.currency}
                      isOwner
                      loading={pendingDueId === due.id}
                      last={index === currentDues.length - 1}
                      onToggle={
                        member.role === 'owner'
                          ? undefined
                          : (paid) => void togglePaid(due.id, paid)
                      }
                    />
                  );
                })}
              </Card>
            </>
          ) : null}

          <View style={styles.actions}>
            <Button
              title="New cycle"
              icon="add"
              onPress={() => router.push('/cycle/new')}
              style={styles.actionButton}
            />
            <Button
              title="Add member"
              icon="person-add-outline"
              variant="secondary"
              onPress={() => router.push('/members')}
              style={styles.actionButton}
            />
          </View>

          <Notice
            plain
            icon="notifications-outline"
            message={`Members get a reminder ${group.reminder_days_before} days before the due date, then have ${group.grace_days} days of grace before a share counts as overdue.`}
          />
        </>
      ) : (
        <>
          <PageHeader title={`Hi, ${firstName}`} subtitle={group.name} />
          <MemberHome
            dues={myDues}
            currency={group.currency}
            graceDays={group.grace_days}
            loading={myDuesQuery.isLoading}
          />
        </>
      )}
    </Screen>
  );
}

function PotCard({
  cycle,
  summary,
  dues,
  group,
}: {
  cycle: BillingCycle;
  summary: CycleSummary;
  dues: Due[];
  group: Group;
}) {
  const segments: DueStatus[] = dues.map((due) => dueStatus(due, cycle, group.grace_days));
  const total = summary.paidCount + summary.unpaidCount;
  const everyonePaid = total > 0 && summary.unpaidCount === 0;
  const headline: DueStatus = everyonePaid
    ? 'paid'
    : summary.overdueCount > 0
      ? 'overdue'
      : 'unpaid';

  return (
    <PressableCard
      tone="hero"
      onPress={() => router.push({ pathname: '/cycle/[id]', params: { id: cycle.id } })}
      accessibilityLabel={`${cycle.label}: ${formatMoney(summary.paidCents, group.currency)} collected of ${formatMoney(summary.totalCents, group.currency)}. Open cycle details.`}
      style={styles.pot}
    >
      <View style={styles.potTop}>
        <AppText variant="bodyStrong" color={colors.textMuted}>
          {cycle.label}
        </AppText>
        <StatusPill
          status={headline}
          label={everyonePaid ? 'Everyone paid' : dueStatusLabel(headline, cycle, group.grace_days)}
        />
      </View>

      <View style={styles.potAmount}>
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
          collected of {formatMoney(summary.totalCents, group.currency)}
        </AppText>
      </View>

      <PotBar segments={segments} height={12} />

      <View style={styles.potFooter}>
        <AppText variant="caption" color={colors.text}>
          {summary.paidCount} of {total} paid
          {summary.overdueCount > 0 ? (
            <AppText variant="caption" color={colors.danger}>
              , {summary.overdueCount} overdue
            </AppText>
          ) : null}
        </AppText>
        <AppText variant="caption" color={colors.textMuted}>
          Due {formatDate(cycle.due_date, 'd MMM')}
        </AppText>
      </View>
    </PressableCard>
  );
}

function MemberHome({
  dues,
  currency,
  graceDays,
  loading,
}: {
  dues: ReturnType<typeof useMyDues>['data'];
  currency: string;
  graceDays: number;
  loading: boolean;
}) {
  const latest = dues?.[0];

  if (loading) {
    return (
      <Card tone="hero" style={styles.placeholder}>
        <AppText variant="body" color={colors.textMuted}>
          Loading your share…
        </AppText>
      </Card>
    );
  }

  if (!latest) {
    return (
      <EmptyState
        icon="checkmark-done-outline"
        title="Nothing to pay yet"
        message="Your share will show up here once the plan owner starts a billing cycle."
      />
    );
  }

  const status = dueStatus(latest, latest.cycle, graceDays);
  const paid = status === 'paid';

  return (
    <>
      <Card tone="hero" style={styles.pot}>
        <View style={styles.potTop}>
          <AppText variant="bodyStrong" color={colors.textMuted}>
            Your share for {latest.cycle.label}
          </AppText>
          <StatusPill status={status} label={dueStatusLabel(status, latest.cycle, graceDays)} />
        </View>
        <AppText
          variant="hero"
          color={paid ? colors.success : colors.primary}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
        >
          {formatMoney(latest.amount_cents, currency)}
        </AppText>
        <View style={styles.stats}>
          <Stat label="Due date" value={formatDate(latest.cycle.due_date)} />
          <Stat
            label="Covers"
            value={`${formatDate(latest.cycle.period_start, 'd MMM')} to ${formatDate(latest.cycle.period_end, 'd MMM')}`}
          />
        </View>
        {paid && latest.paid_at ? (
          <Notice
            tone="success"
            icon="checkmark-circle"
            message={`Recorded as paid on ${formatDate(latest.paid_at)}.`}
            style={styles.potNotice}
          />
        ) : (
          <Notice
            icon="information-circle-outline"
            message="Pay the plan owner directly. They record payments here, and you’ll get a reminder before the due date."
            style={styles.potNotice}
          />
        )}
      </Card>

      {dues && dues.length > 1 ? (
        <>
          <SectionHeader
            title="Earlier cycles"
            actionLabel="See all"
            onAction={() => router.push('/history')}
          />
          <Card style={styles.list}>
            {dues.slice(1, 4).map((due, index, shown) => {
              const dueState = dueStatus(due, due.cycle, graceDays);
              return (
                <View
                  key={due.id}
                  style={[styles.historyRow, index < shown.length - 1 && styles.divided]}
                >
                  <View style={styles.historyIcon}>
                    <Ionicons name="calendar-outline" size={18} color={colors.textMuted} />
                  </View>
                  <View style={styles.historyCopy}>
                    <AppText variant="bodyStrong">{due.cycle.label}</AppText>
                    <AppText variant="caption" color={colors.textMuted}>
                      {formatMoney(due.amount_cents, currency)}, due{' '}
                      {formatDate(due.cycle.due_date, 'd MMM')}
                    </AppText>
                  </View>
                  <StatusPill
                    status={dueState}
                    label={dueStatusLabel(dueState, due.cycle, graceDays)}
                  />
                </View>
              );
            })}
          </Card>
        </>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    minHeight: 180,
    justifyContent: 'center',
  },
  pot: {
    gap: spacing.lg,
    padding: spacing.xl,
  },
  potTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  potAmount: {
    gap: 2,
  },
  potFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginTop: -spacing.xs,
  },
  potNotice: {
    backgroundColor: colors.surface,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  list: {
    paddingVertical: spacing.xs,
  },
  divided: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  actionButton: {
    flex: 1,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  historyIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyCopy: {
    flex: 1,
    gap: 2,
  },
});
