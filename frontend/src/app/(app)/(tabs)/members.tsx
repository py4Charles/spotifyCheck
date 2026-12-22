import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { MembersView } from '@/components/members/MembersView';
import { useMembers, useViewer } from '@/hooks/useAppData';
import { useAddMember, useRemoveMember } from '@/hooks/useMutations';
import { confirmAction } from '@/lib/confirm';
import { errorMessage } from '@/lib/errors';
import { displayNameFromEmail } from '@/lib/format';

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
  const [removingId, setRemovingId] = useState<string | null>(null);

  if (viewer && !isOwner) {
    return <Redirect href="/home" />;
  }

  if (!viewer || !group) {
    return null;
  }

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
    confirmAction({
      title: `Remove ${memberName}?`,
      message: 'They will stop appearing in new billing cycles. Past dues stay in history.',
      confirmText: 'Remove',
      destructive: true,
      onConfirm: () => {
        setRemovingId(memberId);
        removeMemberMutation
          .mutateAsync(memberId)
          .catch((caught) => {
            Alert.alert('Could not remove member', errorMessage(caught));
          })
          .finally(() => {
            setRemovingId(null);
          });
      },
    });
  }

  return (
    <MembersView
      group={group}
      members={membersQuery.data ?? []}
      loading={membersQuery.isLoading}
      refreshing={membersQuery.isRefetching}
      onRefresh={() => void membersQuery.refetch()}
      formOpen={showForm}
      onToggleForm={() => {
        setShowForm((value) => !value);
        if (error) setError(null);
      }}
      onOpenForm={() => setShowForm(true)}
      name={name}
      onNameChange={setName}
      email={email}
      onEmailChange={(value) => {
        setEmail(value);
        if (error) setError(null);
      }}
      error={error}
      adding={addMemberMutation.isPending}
      onAdd={() => void handleAdd()}
      removingId={removingId}
      onRemove={confirmRemove}
    />
  );
}
