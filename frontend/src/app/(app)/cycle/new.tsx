import { Redirect, router } from 'expo-router';
import { useState } from 'react';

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

  return (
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
  );
}
