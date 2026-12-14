import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Field } from '@/components/Field';
import { MemberRow } from '@/components/MemberRow';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { Stat } from '@/components/Stat';
import { useMembers, useViewer } from '@/hooks/useAppData';
import { useAddMember, useRemoveMember } from '@/hooks/useMutations';
import { errorMessage } from '@/lib/errors';
import { displayNameFromEmail, formatMoney } from '@/lib/format';
import { colors, radii, spacing } from '@/lib/theme';

export default function MembersScreen() {
  const viewerQuery = useViewer();
  const viewer = viewerQuery.data;
  const isOwner = viewer?.role === 'owner';
  const group = viewer?.group;
  const membersQuery = useMembers(isOwner ? group?.id : null);
  const addMemberMutation = useAddMember(group?.id ?? '');
  const removeMemberMutation = useRemoveMember(group?.id ?? '');

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (viewer && !isOwner) {
    return <Redirect href="/home" />;
  }

  if (!viewer || !group) {
    return null;
  }

  const members = membersQuery.data ?? [];
  const shareCents = members.length > 0 ? Math.floor(group.plan_cost_cents / members.length) : 0;

  async function handleAdd() {
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid email address.');
      return;
    }

    setError(null);
    try {
      await addMemberMutation.mutateAsync({
        email: cleanEmail,
        displayName: name.trim() || displayNameFromEmail(cleanEmail),
      });
      setName('');
      setEmail('');
      setShowForm(false);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  function confirmRemove(memberId: string, memberName: string) {
    Alert.alert(
      `Remove ${memberName}?`,
      'They will stop appearing in new billing cycles. Past dues stay in history.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            void removeMemberMutation.mutateAsync(memberId).catch((caught) => {
              Alert.alert('Could not remove member', errorMessage(caught));
            });
          },
        },
      ],
    );
  }

  const pendingCount = members.filter((member) => !member.user_id).length;

  return (
    <Screen refreshing={membersQuery.isRefetching} onRefresh={() => void membersQuery.refetch()}>
      <PageHeader
        title="Members"
        subtitle={`${members.length} ${members.length === 1 ? 'person' : 'people'} on ${group.name}`}
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={showForm ? 'Close the add member form' : 'Add a member'}
            onPress={() => setShowForm((value) => !value)}
            style={({ pressed }) => [
              styles.addButton,
              showForm && styles.addButtonOpen,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name={showForm ? 'close' : 'person-add'}
              size={19}
              color={showForm ? colors.text : colors.onPrimary}
            />
          </Pressable>
        }
      />

      {showForm ? (
        <Card tone="hero" style={styles.formCard}>
          <AppText variant="heading">Add a member</AppText>
          <Field
            label="Name"
            value={name}
            onChangeText={setName}
            placeholder="Ama Mensah"
            autoCapitalize="words"
          />
          <Field
            label="Email"
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              if (error) setError(null);
            }}
            placeholder="ama@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            error={error ?? undefined}
            helper="They enter this email when they sign in with their phone number."
          />
          <Button
            title="Add member"
            icon="checkmark"
            loading={addMemberMutation.isPending}
            onPress={() => void handleAdd()}
          />
        </Card>
      ) : null}

      <Card style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <Stat label="Plan total" value={formatMoney(group.plan_cost_cents, group.currency)} />
          <Stat
            label="Each pays about"
            value={formatMoney(shareCents, group.currency)}
            valueColor={colors.primary}
          />
        </View>
        <AppText variant="caption" color={colors.textFaint}>
          Shares are worked out when you start a cycle. Past cycles keep their original split.
        </AppText>
      </Card>

      {membersQuery.isLoading ? (
        <Card>
          <AppText variant="body" color={colors.textMuted}>
            Loading members…
          </AppText>
        </Card>
      ) : members.length === 0 ? (
        <EmptyState
          icon="people-outline"
          title="No members yet"
          message="Add the people who share your Spotify plan."
          actionLabel="Add member"
          onAction={() => setShowForm(true)}
        />
      ) : (
        <Card style={styles.list}>
          {members.map((member, index) => (
            <MemberRow
              key={member.id}
              member={member}
              last={index === members.length - 1}
              right={
                <View style={styles.memberActions}>
                  {!member.user_id ? <Badge label="Invited" /> : null}
                  {member.role !== 'owner' ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${member.display_name}`}
                      onPress={() => confirmRemove(member.id, member.display_name)}
                      hitSlop={8}
                      style={({ pressed }) => [styles.remove, pressed && styles.removePressed]}
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.textFaint} />
                    </Pressable>
                  ) : null}
                </View>
              }
            />
          ))}
        </Card>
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

const styles = StyleSheet.create({
  addButton: {
    width: 48,
    height: 48,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonOpen: {
    backgroundColor: colors.surfaceElevated,
  },
  pressed: {
    opacity: 0.75,
  },
  summaryCard: {
    gap: spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  formCard: {
    gap: spacing.lg,
    padding: spacing.xl,
  },
  list: {
    paddingVertical: spacing.xs,
  },
  memberActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  remove: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removePressed: {
    backgroundColor: colors.surfaceElevated,
  },
});
