import { useMemo, useState } from 'react';
import { Alert, ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { useEffect } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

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

  // Screen transition animation state
  // Fade/scale transition when navigating to/from this screen
  const navProgress = useSharedValue(0);
  const reducedMotion = useReducedMotion();

  // Animated style for screen content - fade and scale on navigation
  const screenStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      // Instant state change for reduced motion - no animation
      return {
        opacity: 1,
        transform: [{ scale: 1 }],
      };
    }
    // Animated transition: 200ms ease-out
    // navProgress goes from 0 to 1 on navigation, 1 to 0 on back
    const t = navProgress.value; // 0 or 1
    const opacity = 1 - Math.abs(t - 0.5) * 2; // smooth fade in/out
    const scale = 1 - Math.abs(t - 0.5) * 0.2; // slight scale change
    return {
      opacity,
      transform: [{ scale }],
    };
  });

  // Animate navigation progress on mount - slight delay to allow navigation to settle
  useEffect(() => {
    // Small delay to allow the navigation to settle
    const timeout = setTimeout(() => {
      // Animate in: progress from 0 to 1
      navProgress.value = 1;
      // Reset after animation completes (slightly longer than 200ms)
      const resetTimeout = setTimeout(() => {
        navProgress.value = 0;
      }, 250);
      return () => clearTimeout(resetTimeout);
    }, 100);
    return () => clearTimeout(timeout);
  }, [reducedMotion]);

  return (
    <View style={styles.container}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});