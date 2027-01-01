import { Redirect, router } from 'expo-router';
import { useState } from 'react';

import { View, StyleSheet } from 'react-native';
import { NewCycleView } from '@/components/cycle/NewCycleView';
import { useMembers, useViewer } from '@/hooks/useAppData';
import { useCreateCycle } from '@/hooks/useMutations';
import {
  defaultCycleLabel,
  defaultDueDateInput,
  endOfCurrentMonthInput,
  isValidDateInput,
  startOfCurrentMonthInput,
} from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { centsToInput, parseMoneyToCents } from '@/lib/format';
import type { Group } from '@/types';
import { useSharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { useEffect } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

export default function NewCycleScreen() {
  const viewerQuery = useViewer();
  const viewer = viewerQuery.data;
  const isOwner = viewer?.role === 'owner';

  if (viewer && !isOwner) {
    return <Redirect href="/home" />;
  }

  if (!viewer?.group) return null;

  return <NewCycleForm key={viewer.group.id} group={viewer.group} />;
}

function NewCycleForm({ group }: { group: Group }) {
  const membersQuery = useMembers(group.id);
  const createCycleMutation = useCreateCycle(group.id);

  const [label, setLabel] = useState(defaultCycleLabel());
  const [periodStart, setPeriodStart] = useState(startOfCurrentMonthInput());
  const [periodEnd, setPeriodEnd] = useState(endOfCurrentMonthInput());
  const [dueDate, setDueDate] = useState(defaultDueDateInput());
  const [amount, setAmount] = useState(centsToInput(group.plan_cost_cents));
  const [error, setError] = useState<string | null>(null);

  const members = membersQuery.data ?? [];

  function edited(setter: (value: string) => void) {
    return (value: string) => {
      setter(value);
      if (error) setError(null);
    };
  }

  async function handleCreate() {
    const total = parseMoneyToCents(amount);
    if (!label.trim()) {
      setError('Add a label for this cycle.');
      return;
    }
    if (!isValidDateInput(periodStart) || !isValidDateInput(periodEnd) || !isValidDateInput(dueDate)) {
      setError('Use YYYY-MM-DD for all dates.');
      return;
    }
    if (periodEnd < periodStart) {
      setError('Period end must be on or after period start.');
      return;
    }
    if (dueDate < periodStart) {
      setError('Due date must be on or after period start.');
      return;
    }
    if (dueDate < periodStart) {
      setError('Due date must be on or after period start.');
      return;
    }
    if (!total) {
      setError('Enter a valid cycle total.');
      return;
    }
    if (members.length === 0) {
      setError('Add members before creating a cycle.');
      return;
    }

    setError(null);
    try {
      const cycle = await createCycleMutation.mutateAsync({
        label: label.trim(),
        periodStart,
        periodEnd,
        dueDate,
        totalCents: total,
      });
      router.replace({ pathname: '/cycle/[id]', params: { id: cycle.id } });
    } catch (caught) {
      setError(errorMessage(caught));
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
      <NewCycleView
        group={group}
        members={members}
        membersLoading={membersQuery.isLoading}
        label={label}
        onLabelChange={edited(setLabel)}
        periodStart={periodStart}
        onPeriodStartChange={edited(setPeriodStart)}
        periodEnd={periodEnd}
        onPeriodEndChange={edited(setPeriodEnd)}
        dueDate={dueDate}
        onDueDateChange={edited(setDueDate)}
        amount={amount}
        onAmountChange={edited(setAmount)}
        error={error}
        creating={createCycleMutation.isPending}
        onBack={() => router.back()}
        onCreate={() => void handleCreate()}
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