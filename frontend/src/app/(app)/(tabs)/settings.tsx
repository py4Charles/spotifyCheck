import { useQueryClient } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { SettingsView } from '@/components/settings/SettingsView';
import { useViewer } from '@/hooks/useAppData';
import { useEnablePushNotifications, useUpdateGroup } from '@/hooks/useMutations';
import { useAuth } from '@/lib/auth';
import { confirmAction } from '@/lib/confirm';
import { errorMessage } from '@/lib/errors';
import { centsToInput, parseMoneyToCents } from '@/lib/format';
import type { Viewer } from '@/types';

export default function SettingsScreen() {
  const viewerQuery = useViewer();
  const viewer = viewerQuery.data;

  if (!viewer?.group) return null;

  return (
    <SettingsForm
      key={viewer.group.id}
      viewer={viewer}
      isOwner={viewer.role === 'owner'}
    />
  );
}

function SettingsForm({ viewer, isOwner }: { viewer: Viewer; isOwner: boolean }) {
  const group = viewer.group;
  const { signOut } = useAuth();
  const queryClient = useQueryClient();
  const updateGroupMutation = useUpdateGroup(group.id);
  const pushMutation = useEnablePushNotifications();

  const [name, setName] = useState(group.name);
  const [amount, setAmount] = useState(centsToInput(group.plan_cost_cents));
  const [currency, setCurrency] = useState(group.currency);
  const [graceDays, setGraceDays] = useState(String(group.grace_days));
  const [reminderDays, setReminderDays] = useState(String(group.reminder_days_before));
  const [timezone, setTimezone] = useState(group.timezone);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    const planCostCents = parseMoneyToCents(amount);
    const grace = Number(graceDays);
    const reminder = Number(reminderDays);

    if (!name.trim()) {
      setError('Plan name is required.');
      return;
    }
    if (!planCostCents) {
      setError('Enter a valid monthly total.');
      return;
    }
    if (!Number.isInteger(grace) || grace < 0) {
      setError('Grace period must be a whole number of days.');
      return;
    }
    if (!Number.isInteger(reminder) || reminder < 0) {
      setError('Reminder days must be a whole number.');
      return;
    }

    setError(null);
    try {
      await updateGroupMutation.mutateAsync({
        name: name.trim(),
        currency: currency.trim().toUpperCase(),
        plan_cost_cents: planCostCents,
        grace_days: grace,
        reminder_days_before: reminder,
        timezone: timezone.trim(),
      });
      Alert.alert('Saved', 'Your plan settings were updated.');
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  async function enablePush() {
    try {
      await pushMutation.mutateAsync();
      Alert.alert('Notifications on', 'You’ll get payment reminders on this device.');
    } catch (caught) {
      Alert.alert('Could not enable notifications', errorMessage(caught));
    }
  }

  function handleSignOut() {
    confirmAction({
      title: 'Sign out?',
      message: 'Your plan data stays safe in the cloud.',
      confirmText: 'Sign out',
      destructive: true,
      onConfirm: () => {
        void (async () => {
          try {
            await signOut();
            queryClient.clear();
            router.replace('/sign-in');
          } catch (caught) {
            Alert.alert('Could not sign out', errorMessage(caught));
          }
        })();
      },
    });
  }

  return (
    <SettingsView
      viewer={viewer}
      group={group}
      isOwner={isOwner}
      appVersion={Constants.expoConfig?.version ?? '1.0.0'}
      name={name}
      onNameChange={(value) => {
        setName(value);
        if (error) setError(null);
      }}
      amount={amount}
      onAmountChange={(value) => {
        setAmount(value);
        if (error) setError(null);
      }}
      currency={currency}
      onCurrencyChange={(value) => {
        setCurrency(value);
        if (error) setError(null);
      }}
      graceDays={graceDays}
      onGraceDaysChange={(value) => {
        setGraceDays(value);
        if (error) setError(null);
      }}
      reminderDays={reminderDays}
      onReminderDaysChange={(value) => {
        setReminderDays(value);
        if (error) setError(null);
      }}
      timezone={timezone}
      onTimezoneChange={(value) => {
        setTimezone(value);
        if (error) setError(null);
      }}
      error={error}
      saving={updateGroupMutation.isPending}
      onSave={() => void handleSave()}
      onEnablePush={() => void enablePush()}
      pushPending={pushMutation.isPending}
      onSignOut={handleSignOut}
    />
  );
}
