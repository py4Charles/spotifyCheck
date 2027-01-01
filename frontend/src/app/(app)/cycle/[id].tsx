import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { useEffect } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});