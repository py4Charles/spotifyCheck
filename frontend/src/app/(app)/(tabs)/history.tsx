import { router } from 'expo-router';
import { useMemo } from 'react';

import { HistoryView } from '@/components/history/HistoryView';
import { useMyDues, useOwnerCycleSummaries, useViewer } from '@/hooks/useAppData';
import { summarizeCycles } from '@/lib/summaries';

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

  return (
    <HistoryView
      isOwner={Boolean(isOwner)}
      currency={group.currency}
      graceDays={group.grace_days}
      summaries={summaries}
      myDues={myDues}
      loading={loading}
      refreshing={refreshing}
      onRefresh={refresh}
      onOpenCycle={(cycleId) =>
        router.push({ pathname: '/cycle/[id]', params: { id: cycleId } })
      }
    />
  );
}
