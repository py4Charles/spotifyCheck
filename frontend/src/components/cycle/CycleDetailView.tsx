import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { DetailRow } from '@/components/DetailRow';
import { DueRow } from '@/components/DueRow';
import { EmptyState } from '@/components/EmptyState';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';
import { PotBar } from '@/components/PotBar';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { Stat } from '@/components/Stat';
import { StatusPill } from '@/components/StatusPill';
import { dueStatus, dueStatusLabel } from '@/lib/dates';
import { formatDate, formatMoney } from '@/lib/format';
import { colors, spacing } from '@/lib/theme';
import type {
  BillingCycle,
  CycleSummary,
  Due,
  DueStatus,
  Group,
  GroupMember,
} from '@/types';

export type CycleDetailViewProps = {
  cycle: BillingCycle;
  group: Group;
  viewerId: string;
  isOwner: boolean;
  members: GroupMember[];
  dues: Due[];
  summary: CycleSummary | null;
  refreshing: boolean;
  onRefresh: () => void;
  pendingDueId?: string | null;
  onTogglePaid?: (dueId: string, paid: boolean) => void;
};

export function CycleDetailView({
  cycle,
  group,
  viewerId,
  isOwner,
  members,
  dues,
  summary,
  refreshing,
  onRefresh,
  pendingDueId,
  onTogglePaid,
}: CycleDetailViewProps) {
  const membersById = useMemo(
    () => new Map(members.map((member) => [member.id, member])),
    [members],
  );

  const myDue = dues.find((due) => due.member_id === viewerId);
  const myStatus = myDue ? dueStatus(myDue, cycle, group.grace_days) : null;

  return (
    <Screen contentStyle={styles.content} refreshing={refreshing} onRefresh={onRefresh}>
      <PageHeader
        title={cycle.label}
        subtitle={`${formatDate(cycle.period_start, 'd MMM')} to ${formatDate(cycle.period_end, 'd MMM yyyy')}`}
        showBack
      />

      {isOwner && summary ? (
        <OwnerDetail
          cycle={cycle}
          group={group}
          membersById={membersById}
          dues={dues}
          summary={summary}
          pendingDueId={pendingDueId}
          onTogglePaid={onTogglePaid}
        />
      ) : myDue && myStatus ? (
        <MemberDetail
          cycle={cycle}
          group={group}
          myDue={myDue}
          myStatus={myStatus}
        />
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

function OwnerDetail({
  cycle,
  group,
  membersById,
  dues,
  summary,
  pendingDueId,
  onTogglePaid,
}: {
  cycle: BillingCycle;
  group: Group;
  membersById: Map<string, GroupMember>;
  dues: Due[];
  summary: CycleSummary;
  pendingDueId?: string | null;
  onTogglePaid?: (dueId: string, paid: boolean) => void;
}) {
  const segments = dues.map((due) => dueStatus(due, cycle, group.grace_days));
  const totalCount = summary.paidCount + summary.unpaidCount;
  const hasRecords = totalCount > 0;
  const everyonePaid = hasRecords && summary.unpaidCount === 0;
  const waitingCount = Math.max(0, summary.unpaidCount - summary.overdueCount);
  const percent =
    summary.totalCents > 0
      ? Math.round((summary.paidCents / summary.totalCents) * 100)
      : 0;
  const headline: DueStatus = everyonePaid
    ? 'paid'
    : summary.overdueCount > 0
      ? 'overdue'
      : 'unpaid';
  const headlineLabel = everyonePaid
    ? 'Everyone paid'
    : dueStatusLabel(headline, cycle, group.grace_days);

  return (
    <>
      <Card tone="hero" style={styles.hero}>
        <View style={styles.heroTop}>
          <AppText variant="label" color={colors.textMuted}>
            Collected
          </AppText>
          {hasRecords ? <StatusPill status={headline} label={headlineLabel} /> : null}
        </View>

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
            {hasRecords
              ? `${percent}% of ${formatMoney(summary.totalCents, group.currency)} collected`
              : 'No payment records for this cycle yet'}
          </AppText>
        </View>

        {hasRecords ? <PotBar segments={segments} height={12} /> : null}

        <View style={styles.stats}>
          <Stat label="Paid" value={String(summary.paidCount)} valueColor={colors.success} />
          <Stat label="Waiting" value={String(waitingCount)} />
          <Stat
            label="Overdue"
            value={String(summary.overdueCount)}
            valueColor={summary.overdueCount > 0 ? colors.danger : colors.text}
          />
        </View>
      </Card>

      <View style={styles.section}>
        <SectionHeader title="Payments" />
        <AppText variant="caption" color={colors.textFaint}>
          Tap a circle to mark a share paid or unpaid. Payments are dated the day you record them.
        </AppText>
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
                    member.role === 'owner' || !onTogglePaid
                      ? undefined
                      : (paid) => onTogglePaid(due.id, paid)
                  }
                />
              );
            })
          )}
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Details" />
        <Card style={styles.details}>
          <DetailRow label="Cycle total" value={formatMoney(cycle.total_cents, group.currency)} />
          <DetailRow label="Each share" value={formatMoney(cycle.share_cents, group.currency)} />
          <DetailRow
            label="Split between"
            value={`${cycle.member_count} ${cycle.member_count === 1 ? 'person' : 'people'}`}
          />
          <DetailRow label="Due date" value={formatDate(cycle.due_date)} />
          <DetailRow
            label="Grace period"
            value={`${group.grace_days} ${group.grace_days === 1 ? 'day' : 'days'}`}
            last
          />
        </Card>
      </View>
    </>
  );
}

function MemberDetail({
  cycle,
  group,
  myDue,
  myStatus,
}: {
  cycle: BillingCycle;
  group: Group;
  myDue: Due;
  myStatus: DueStatus;
}) {
  const paid = myStatus === 'paid';

  return (
    <>
      <Card tone="hero" style={styles.hero}>
        <View style={styles.heroTop}>
          <AppText variant="bodyStrong" color={colors.textMuted}>
            Your share
          </AppText>
          <StatusPill status={myStatus} label={dueStatusLabel(myStatus, cycle, group.grace_days)} />
        </View>

        <View style={styles.heroAmount}>
          <AppText
            variant="hero"
            color={paid ? colors.success : colors.primary}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            {formatMoney(myDue.amount_cents, group.currency)}
          </AppText>
          <AppText variant="body" color={colors.textMuted}>
            Due {formatDate(cycle.due_date)}
          </AppText>
        </View>

        {myDue.paid_at ? (
          <Notice
            tone="success"
            icon="checkmark-circle"
            message={`Recorded as paid on ${formatDate(myDue.paid_at)}.`}
          />
        ) : myStatus === 'overdue' ? (
          <Notice
            icon="alert-circle-outline"
            message="This share is past its due date. Pay the plan owner directly — they record payments here."
            style={styles.heroNotice}
          />
        ) : (
          <Notice
            icon="information-circle-outline"
            message="The plan owner records payments. Contact them if this looks wrong."
            style={styles.heroNotice}
          />
        )}
      </Card>

      <View style={styles.section}>
        <SectionHeader title="Details" />
        <Card style={styles.details}>
          <DetailRow label="Due date" value={formatDate(cycle.due_date)} />
          <DetailRow
            label="Covers"
            value={`${formatDate(cycle.period_start, 'd MMM')} to ${formatDate(cycle.period_end, 'd MMM')}`}
          />
          <DetailRow label="Cycle total" value={formatMoney(cycle.total_cents, group.currency)} />
          <DetailRow
            label="Split between"
            value={`${cycle.member_count} ${cycle.member_count === 1 ? 'person' : 'people'}`}
          />
          <DetailRow
            label="Grace period"
            value={`${group.grace_days} ${group.grace_days === 1 ? 'day' : 'days'}`}
            last
          />
        </Card>
      </View>
    </>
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
  heroNotice: {
    backgroundColor: colors.surface,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  section: {
    gap: spacing.md,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
  },
  listEmpty: {
    paddingVertical: spacing.md,
  },
  details: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
  },
});
