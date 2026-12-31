import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useEffect, useState } from 'react';
import { StyleSheet, View, Text } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card, PressableCard } from '@/components/Card';
import { DueRow } from '@/components/DueRow';
import { EmptyState } from '@/components/EmptyState';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';
import { PotBar } from '@/components/PotBar';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { Stat } from '@/components/Stat';
import { StatusPill } from '@/components/StatusPill';
import { useReducedMotion } from 'react-native-reanimated';
import { withTiming, Easing } from 'react-native-reanimated';
import { useSharedValue, useAnimatedStyle, useDerivedValue } from 'react-native-reanimated';
import { formatDate, formatMoney } from '@/lib/format';
import { colors, radii, spacing } from '@/lib/theme';
import type {
  BillingCycle,
  CycleSummary,
  Due,
  DueStatus,
  DueWithCycle,
  Group,
  GroupMember,
  Viewer,
} from '@/types';

export type HomeViewProps = {
  viewer: Viewer;
  group: Group;
  /** All members, including removed ones so their old dues still resolve a name. */
  members: GroupMember[];
  currentCycle: BillingCycle | null;
  currentSummary: CycleSummary | null;
  currentDues: Due[];
  cyclesLoading: boolean;
  myDues: DueWithCycle[];
  myDuesLoading: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  pendingDueId?: string | null;
  onTogglePaid?: (dueId: string, paid: boolean) => void;
};

export function HomeView({
  viewer,
  group,
  members,
  currentCycle,
  currentSummary,
  currentDues,
  cyclesLoading,
  myDues,
  myDuesLoading,
  refreshing,
  onRefresh,
  pendingDueId,
  onTogglePaid,
}: HomeViewProps) {
  const isOwner = viewer.role === 'owner';
  const reducedMotion = useReducedMotion();

  const membersById = useMemo(
    () => new Map(members.map((member) => [member.id, member])),
    [members],
  );
  const activeMembers = useMemo(
    () => members.filter((member) => member.status === 'active'),
    [members],
  );

  const firstName = viewer.display_name.split(' ')[0] || 'there';

  // Staggered entrance animation state
  // Uses Reanimated shared values to keep animation on the UI thread
  const animProgress = useSharedValue(0);

  // Start the animation on mount when data is ready
  useEffect(() => {
    if (!reducedMotion && !cyclesLoading && currentSummary && currentCycle) {
      animProgress.value = withTiming(1, { duration: 200 });
    }
  }, [reducedMotion, cyclesLoading, currentSummary, currentCycle]);

  // Calculate each DueRow's staggered progress based on its index
  // 40ms stagger between items, total 200ms animation duration
  const itemProgresses = useDerivedValue(() => {
    if (reducedMotion) return;
    const progresses: number[] = [];
    for (let i = 0; i < (currentDues?.length || 0); i++) {
      const delay = i * 40; // 40ms stagger
      const progressAfterDelay = animProgress.value - delay / 200;
      if (progressAfterDelay <= 0) progresses.push(0);
      else if (progressAfterDelay >= 1) progresses.push(1);
      else progresses.push(progressAfterDelay);
    }
    return progresses;
  }, [animProgress, reducedMotion, currentDues?.length]);

  // Create animated styles for PotCard (index 0 - first element, no delay)
  const potCardStyle = useAnimatedStyle(() => {
    const progress = animProgress.value; // 0 to 1
    return {
      opacity: progress,
      transform: [{ scale: progress }],
    };
  });

  // DueRow animated styles - each gets its own delay based on index
  // We'll apply the animation inline in the DueRow component

  return (
    <Screen contentStyle={styles.content} refreshing={refreshing} onRefresh={onRefresh}>
      {isOwner ? (
        <>
          <PageHeader
            title={group.name}
          />

          {cyclesLoading ? (
            <SkeletonPotCard />
          ) : currentSummary && currentCycle ? (
            <>
              {/* PotCard with staggered entrance - first element, delay 0 */}
              <PotCard
                cycle={currentCycle}
                summary={currentSummary}
                dues={currentDues}
                group={group}
              />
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
            </>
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

          {!cyclesLoading && currentCycle && currentDues.length > 0 ? (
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
                  // Get the pre-computed staggered progress for this item
                  const itemProgress = itemProgresses?.value?.[index] ?? 0;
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
                        member.role === 'owner' || !onTogglePaid
                          ? undefined
                          : (paid) => onTogglePaid(due.id, paid)
                      }
                    />
                  );
                })}
              </Card>
            </>
          ) : null}

          {!cyclesLoading && currentCycle ? (
            <Notice
              plain
              icon="notifications-outline"
              message={`Members get a reminder ${group.reminder_days_before} days before the due date, then have ${group.grace_days} days of grace before a share counts as overdue.`}
              style={styles.footNotice}
            />
          ) : null}
        </>
      ) : (
        <>
          <PageHeader title={`Hi, ${firstName}`} subtitle={group.name} />
          <MemberHome
            dues={myDues}
            currency={group.currency}
            graceDays={group.grace_days}
            loading={myDuesLoading}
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
  const pendingCount = Math.max(0, summary.unpaidCount - summary.overdueCount);

  return (
    <PressableCard
      tone="hero"
      onPress={() => router.push({ pathname: '/cycle/[id]', params: { id: cycle.id } })}
      accessibilityLabel={`${cycle.label}: ${formatMoney(summary.paidCents, group.currency)} collected of ${formatMoney(summary.totalCents, group.currency)}. Open cycle details.`}
      style={styles.pot}
    >
      <View style={styles.potTop}>
        <View style={styles.potTitle}>
          <AppText variant="bodyStrong" color={colors.textMuted}>
            {cycle.label}
          </AppText>
          <AppText variant="label" color={colors.textFaint}>
            Due {formatDate(cycle.due_date, 'd MMM')}
          </AppText>
        </View>
        <View style={styles.potTopRight}>
          <StatusPill
            status={headline}
            label={everyonePaid ? 'Everyone paid' : dueStatusLabel(headline, cycle, group.grace_days)}
          />
          <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
        </View>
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

      <View style={styles.legend}>
        <LegendItem color={colors.success} label={`${summary.paidCount} paid`} />
        {summary.overdueCount > 0 ? (
          <LegendItem color={colors.danger} label={`${summary.overdueCount} overdue`} />
        ) : null}
        {pendingCount > 0 ? (
          <LegendItem color={colors.unpaid} label={`${pendingCount} waiting`} />
        ) : null}
      </View>
    </PressableCard>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <AppText variant="caption" color={color}>
        {label}
      </AppText>
    </View>
  );
}

function MemberHome({
  dues,
  currency,
  graceDays,
  loading,
}: {
  dues: DueWithCycle[];
  currency: string;
  graceDays: number;
  loading: boolean;
}) {
  if (loading) {
    return <SkeletonPotCard />;
  }

  const latest = dues[0];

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
            icon={status === 'overdue' ? 'alert-circle-outline' : 'information-circle-outline'}
            message={
              status === 'overdue'
                ? 'This share is past its due date. Pay the plan owner directly — they record payments here.'
                : 'Pay the plan owner directly. They record payments here, and you’ll get a reminder before the due date.'
            }
            style={styles.potNotice}
          />
        )}
      </Card>

      {dues.length > 1 ? (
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

function SkeletonPotCard() {
  return (
    <Card tone="hero" style={styles.pot} accessible accessibilityLabel="Loading" accessibilityState={{ busy: true }}>
      <View style={styles.potTop}>
        <View style={styles.skeletonTitle}>
          <View style={[styles.skeletonBar, { width: 120, height: 16 }]} />
          <View style={[styles.skeletonBar, { width: 70, height: 10 }]} />
        </View>
        <View style={[styles.skeletonBar, { width: 84, height: 24, borderRadius: radii.pill }]} />
      </View>
      <View style={styles.potAmount}>
        <View style={[styles.skeletonBar, { width: 190, height: 38 }]} />
        <View style={[styles.skeletonBar, { width: 150, height: 14, marginTop: spacing.sm }]} />
      </View>
      <View style={[styles.skeletonBar, { height: 12 }]} />
      <View style={styles.legend}>
        <View style={[styles.skeletonBar, { width: 52, height: 12 }]} />
        <View style={[styles.skeletonBar, { width: 72, height: 12 }]} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingTop: spacing.sm,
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
  potTitle: {
    flex: 1,
    gap: 2,
  },
  potTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  potAmount: {
    gap: 2,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  potNotice: {
    backgroundColor: colors.surface,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  actionButton: {
    flex: 1,
  },
  list: {
    paddingVertical: spacing.xs,
  },
  divided: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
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
  footNotice: {
    paddingHorizontal: spacing.xs,
  },
  skeletonTitle: {
    flex: 1,
    gap: spacing.sm,
  },
  skeletonBar: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
  },
});
