import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { dueStatus, dueStatusLabel } from '@/lib/dates';
import { formatDate, formatMoney } from '@/lib/format';
import { colors, radii, spacing } from '@/lib/theme';

import type { BillingCycle, Due, DueStatus, GroupMember } from '@/types';

import { AppText } from './AppText';
import { Avatar } from './Avatar';
import { Badge } from './Badge';

type DueRowProps = {
  member: GroupMember;
  due: Due;
  cycle: BillingCycle;
  graceDays: number;
  currency: string;
  isOwner: boolean;
  loading?: boolean;
  onToggle?: (paid: boolean) => void;
  last?: boolean;
};

export function DueRow({
  member,
  due,
  cycle,
  graceDays,
  currency,
  isOwner,
  loading = false,
  onToggle,
  last = false,
}: DueRowProps) {
  const status = dueStatus(due, cycle, graceDays);
  const label = dueStatusLabel(status, cycle, graceDays);
  const detail = due.paid_at ? `Paid ${formatDate(due.paid_at, 'd MMM')}` : label;

  return (
    <View style={[styles.row, !last && styles.divided]}>
      <Avatar name={member.display_name} />
      <View style={styles.copy}>
        <View style={styles.nameRow}>
          <AppText variant="bodyStrong" numberOfLines={1} style={styles.name}>
            {member.display_name}
          </AppText>
          {member.role === 'owner' ? <Badge label="You" tone="gold" /> : null}
        </View>
        <AppText variant="caption" color={STATUS_COLOR[status]}>
          {formatMoney(due.amount_cents, currency)}, {detail.charAt(0).toLowerCase() + detail.slice(1)}
        </AppText>
        {due.note ? (
          <AppText variant="caption" color={colors.textFaint} numberOfLines={2}>
            {due.note}
          </AppText>
        ) : null}
      </View>
      {isOwner && onToggle ? (
        <PaidToggle
          paid={status === 'paid'}
          status={status}
          loading={loading}
          name={member.display_name}
          onPress={() => onToggle(status !== 'paid')}
        />
      ) : (
        <StatusMark status={status} />
      )}
    </View>
  );
}

const STATUS_COLOR: Record<DueStatus, string> = {
  paid: colors.success,
  overdue: colors.danger,
  unpaid: colors.textMuted,
};

function PaidToggle({
  paid,
  status,
  loading,
  name,
  onPress,
}: {
  paid: boolean;
  status: DueStatus;
  loading: boolean;
  name: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: paid, busy: loading, disabled: loading }}
      accessibilityLabel={paid ? `Undo payment for ${name}` : `Mark ${name} as paid`}
      accessibilityHint={paid ? 'Marks this share as unpaid again' : 'Records this share as paid today'}
      disabled={loading}
      onPress={onPress}
      hitSlop={10}
      style={({ pressed }) => [
        styles.toggle,
        paid ? styles.togglePaid : status === 'overdue' ? styles.toggleOverdue : styles.toggleOpen,
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={paid ? colors.background : colors.text} />
      ) : paid ? (
        <Ionicons name="checkmark" size={20} color={colors.background} />
      ) : null}
    </Pressable>
  );
}

function StatusMark({ status }: { status: DueStatus }) {
  if (status === 'paid') {
    return (
      <View style={[styles.toggle, styles.togglePaid]} accessibilityLabel="Paid">
        <Ionicons name="checkmark" size={20} color={colors.background} />
      </View>
    );
  }
  return (
    <View
      style={[styles.toggle, status === 'overdue' ? styles.toggleOverdue : styles.toggleOpen]}
      accessibilityLabel={status === 'overdue' ? 'Overdue' : 'Unpaid'}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  divided: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  name: {
    flexShrink: 1,
  },
  toggle: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  toggleOpen: {
    borderColor: colors.borderStrong,
  },
  toggleOverdue: {
    borderColor: colors.danger,
  },
  togglePaid: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  pressed: {
    opacity: 0.7,
  },
});
