import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Field } from '@/components/Field';
import { MemberRow } from '@/components/MemberRow';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { Stat } from '@/components/Stat';
import { formatMoney } from '@/lib/format';
import { colors, radii, spacing } from '@/lib/theme';
import type { Group, GroupMember } from '@/types';

export type MembersViewProps = {
  group: Group;
  members: GroupMember[];
  loading: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  formOpen: boolean;
  onToggleForm: () => void;
  onOpenForm: () => void;
  name: string;
  onNameChange: (value: string) => void;
  email: string;
  onEmailChange: (value: string) => void;
  error: string | null;
  adding: boolean;
  onAdd: () => void;
  removingId?: string | null;
  onRemove: (memberId: string, memberName: string) => void;
};

export function MembersView({
  group,
  members,
  loading,
  refreshing,
  onRefresh,
  formOpen,
  onToggleForm,
  onOpenForm,
  name,
  onNameChange,
  email,
  onEmailChange,
  error,
  adding,
  onAdd,
  removingId,
  onRemove,
}: MembersViewProps) {
  const pendingCount = members.filter((member) => !member.user_id).length;
  const count = members.length;

  return (
    <Screen
      contentStyle={styles.content}
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      <PageHeader
        title="Members"
        subtitle={`${count} ${count === 1 ? 'person' : 'people'} on ${group.name}`}
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={formOpen ? 'Close the add member form' : 'Add a member'}
            accessibilityState={{ disabled: adding }}
            disabled={adding}
            onPress={onToggleForm}
            style={({ pressed }) => [
              styles.toggle,
              formOpen && styles.toggleOpen,
              pressed && styles.pressed,
              adding && styles.disabled,
            ]}
          >
            <Ionicons
              name={formOpen ? 'close' : 'person-add'}
              size={17}
              color={formOpen ? colors.text : colors.onPrimary}
            />
            <AppText variant="caption" color={formOpen ? colors.text : colors.onPrimary}>
              {formOpen ? 'Close' : 'Add member'}
            </AppText>
          </Pressable>
        }
      />

      {!loading && count > 0 ? <SplitCard group={group} count={count} /> : null}

      {formOpen ? (
        <Card style={styles.formCard}>
          <View style={styles.formHeader}>
            <AppText variant="heading">Add a member</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              Add them before you start a cycle so they’re included in the split.
            </AppText>
          </View>
          <Field
            label="Name"
            value={name}
            onChangeText={onNameChange}
            placeholder="Ama Mensah"
            autoCapitalize="words"
            editable={!adding}
          />
          <Field
            label="Email"
            value={email}
            onChangeText={onEmailChange}
            placeholder="ama@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!adding}
            error={error ?? undefined}
            helper="They enter this email when they sign in with their phone number."
          />
          <Button
            title="Add member"
            icon="checkmark"
            loading={adding}
            onPress={onAdd}
          />
        </Card>
      ) : null}

      {loading ? (
        <Card style={styles.list} accessible accessibilityLabel="Loading members" accessibilityState={{ busy: true }}>
          {[0, 1, 2].map((row) => (
            <View
              key={row}
              style={[styles.skeletonRow, row < 2 && styles.divided]}
            >
              <View style={styles.skeletonAvatar} />
              <View style={styles.skeletonCopy}>
                <View style={[styles.skeletonBar, { width: row === 1 ? 120 : 140, height: 14 }]} />
                <View style={[styles.skeletonBar, { width: 180, height: 11 }]} />
              </View>
            </View>
          ))}
        </Card>
      ) : count === 0 ? (
        <EmptyState
          icon="people-outline"
          title="No members yet"
          message="Add the people who share your plan. Each one joins the split the next time you start a cycle."
          actionLabel="Add member"
          onAction={onOpenForm}
        />
      ) : (
        <>
          <SectionHeader title="On the plan" />
          <Card style={styles.list}>
            {members.map((member, index) => (
              <MemberRow
                key={member.id}
                member={member}
                last={index === count - 1}
                right={
                  member.role !== 'owner' ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${member.display_name}`}
                      accessibilityState={{
                        disabled: removingId === member.id,
                        busy: removingId === member.id,
                      }}
                      disabled={removingId === member.id}
                      onPress={() => onRemove(member.id, member.display_name)}
                      style={({ pressed }) => [styles.remove, pressed && styles.removePressed]}
                    >
                      {removingId === member.id ? (
                        <ActivityIndicator size="small" color={colors.textFaint} />
                      ) : (
                        <Ionicons name="trash-outline" size={18} color={colors.textFaint} />
                      )}
                    </Pressable>
                  ) : null
                }
              />
            ))}
          </Card>
        </>
      )}

      {pendingCount > 0 ? (
        <Notice
          plain
          icon="mail-outline"
          message="Invited members join automatically once they sign in and enter the email you added."
        />
      ) : null}
    </Screen>
  );
}

function SplitCard({ group, count }: { group: Group; count: number }) {
  const solo = count === 1;
  const shareCents = Math.floor(group.plan_cost_cents / count);

  return (
    <Card tone="hero" style={styles.hero}>
      <View style={styles.heroTop}>
        <AppText variant="label" color={colors.textMuted}>
          {solo ? 'Each share' : 'Each share, about'}
        </AppText>
        <Ionicons name="pie-chart-outline" size={18} color={colors.textMuted} />
      </View>

      <View style={styles.heroAmount}>
        <AppText
          variant="hero"
          color={colors.primary}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
        >
          {formatMoney(shareCents, group.currency)}
        </AppText>
        <AppText variant="body" color={colors.textMuted}>
          {solo
            ? 'a month — you’re the only one on the plan'
            : `a month, split ${count} ways`}
        </AppText>
      </View>

      <View style={styles.heroStats}>
        <Stat
          label="Plan total"
          value={formatMoney(group.plan_cost_cents, group.currency)}
        />
        <Stat label="People" value={`${count} ${solo ? 'person' : 'people'}`} />
      </View>

      <AppText variant="caption" color={colors.textFaint}>
        Shares are worked out when you start a cycle — leftover cents go one each to the
        earliest members. Past cycles keep their original split.
      </AppText>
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
  toggle: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
  },
  toggleOpen: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.75,
  },
  disabled: {
    opacity: 0.45,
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
  formCard: {
    gap: spacing.lg,
    padding: spacing.xl,
  },
  formHeader: {
    gap: spacing.xs,
  },
  list: {
    paddingVertical: spacing.xs,
  },
  divided: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  remove: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removePressed: {
    backgroundColor: colors.surfaceElevated,
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  skeletonAvatar: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
  },
  skeletonCopy: {
    flex: 1,
    gap: spacing.sm,
  },
  skeletonBar: {
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
  },
});
