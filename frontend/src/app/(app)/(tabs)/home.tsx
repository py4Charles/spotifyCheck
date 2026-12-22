import { useMemo, useState } from 'react';
import { Alert } from 'react-native';

import { HomeView } from '@/components/home/HomeView';
import { LoadingScreen } from '@/components/LoadingScreen';
import { useMembers, useMyDues, useOwnerCycleSummaries, useViewer } from '@/hooks/useAppData';
import { useRecordPayment } from '@/hooks/useMutations';
import { errorMessage } from '@/lib/errors';
import { summarizeCycles } from '@/lib/summaries';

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

  const currentCycle = cyclesQuery.cyclesQuery.data?.[0] ?? null;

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

  return (
    <HomeView
      viewer={viewer}
      group={group}
      members={membersQuery.data ?? []}
      currentCycle={currentCycle}
      currentSummary={currentSummary}
      currentDues={currentDues}
      cyclesLoading={cyclesQuery.cyclesQuery.isLoading}
      myDues={myDues}
      myDuesLoading={myDuesQuery.isLoading}
      refreshing={refreshing}
      onRefresh={refresh}
      pendingDueId={pendingDueId}
      onTogglePaid={(dueId, paid) => void togglePaid(dueId, paid)}
    />
  );
}
