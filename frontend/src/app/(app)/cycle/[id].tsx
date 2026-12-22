import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert } from 'react-native';

import { CycleDetailView } from '@/components/cycle/CycleDetailView';
import { ErrorState } from '@/components/ErrorState';
import { LoadingScreen } from '@/components/LoadingScreen';
import { useCycle, useCycleDues, useMembers, useViewer } from '@/hooks/useAppData';
import { useRecordPayment } from '@/hooks/useMutations';
import { errorMessage } from '@/lib/errors';
import { summarizeCycles } from '@/lib/summaries';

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

  return (
    <CycleDetailView
      cycle={cycle}
      group={group}
      viewerId={viewer.id}
      isOwner={Boolean(isOwner)}
      members={membersQuery.data ?? []}
      dues={dues}
      summary={summary}
      refreshing={refreshing}
      onRefresh={refresh}
      pendingDueId={pendingDueId}
      onTogglePaid={(dueId, paid) => void togglePaid(dueId, paid)}
    />
  );
}
