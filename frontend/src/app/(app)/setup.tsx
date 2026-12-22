import { useQueryClient } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Field } from '@/components/Field';
import { LogoMark } from '@/components/LogoMark';
import { Notice } from '@/components/Notice';
import { Screen } from '@/components/Screen';
import { queryKeys, useViewer } from '@/hooks/useAppData';
import { useCreateGroup } from '@/hooks/useMutations';
import { fetchBootstrap } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import {
  APP_NAME,
  CURRENCY_OPTIONS,
  DEFAULT_CURRENCY,
  DEFAULT_GRACE_DAYS,
  DEFAULT_PLAN_COST_CENTS,
  DEFAULT_REMINDER_DAYS_BEFORE,
  DEFAULT_TIMEZONE,
} from '@/lib/constants';
import { errorMessage } from '@/lib/errors';
import { centsToInput, parseMoneyToCents } from '@/lib/format';
import { colors, radii, spacing } from '@/lib/theme';

const STEPS: { title: string; body: string }[] = [
  {
    title: 'Set the plan cost',
    body: 'What you pay for the family plan each month.',
  },
  {
    title: 'Add the people on it',
    body: 'They sign in with the email you invite and see their share.',
  },
  {
    title: 'Start a cycle',
    body: 'Every share is worked out to the pesewa and marked due.',
  },
];

export default function SetupScreen() {
  const { user } = useAuth();
  const viewerQuery = useViewer();
  const queryClient = useQueryClient();
  const createGroupMutation = useCreateGroup();
  const { width } = useWindowDimensions();
  const wide = width >= 900;

  const [name, setName] = useState('Spotify Family');
  const [amount, setAmount] = useState(centsToInput(DEFAULT_PLAN_COST_CENTS));
  const [currency, setCurrency] = useState(DEFAULT_CURRENCY);
  const [error, setError] = useState<string | null>(null);

  if (viewerQuery.data) {
    return <Redirect href="/home" />;
  }

  async function handleCreate() {
    if (!user) return;
    const planCostCents = parseMoneyToCents(amount);
    if (!name.trim()) {
      setError('Give your plan a name.');
      return;
    }
    if (!planCostCents) {
      setError('Enter the monthly plan total.');
      return;
    }

    setError(null);
    try {
      await createGroupMutation.mutateAsync({
        name: name.trim(),
        currency,
        planCostCents,
        reminderDaysBefore: DEFAULT_REMINDER_DAYS_BEFORE,
        graceDays: DEFAULT_GRACE_DAYS,
        timezone: DEFAULT_TIMEZONE,
      });

      await queryClient.fetchQuery({
        queryKey: queryKeys.viewer(user.id),
        queryFn: () => fetchBootstrap(user.id),
      });

      router.replace('/home');
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  return (
    <Screen contentStyle={[styles.content, wide && styles.contentWide]} edges={['top', 'bottom']}>
      <View style={[styles.shell, wide && styles.shellWide]}>
        <View style={[styles.brandPanel, wide && styles.brandPanelWide]}>
          <View style={styles.wordmark}>
            <LogoMark size={40} />
            <AppText variant="heading">{APP_NAME}</AppText>
          </View>

          <View style={styles.brandCopy}>
            <AppText
              variant={wide ? 'hero' : 'title'}
              accessibilityRole="header"
              style={wide && styles.headlineWide}
            >
              Set up your plan
            </AppText>
            <AppText variant="body" color={colors.textMuted} style={styles.tagline}>
              Tell us what the plan you share costs. Next you can add the people on it and start a
              billing cycle.
            </AppText>
          </View>

          {wide ? (
            <View style={styles.steps}>
              {STEPS.map((step, index) => {
                const current = index === 0;
                return (
                  <View
                    key={step.title}
                    style={[styles.step, index > 0 && styles.stepDivided]}
                  >
                    <View style={[styles.stepTile, current && styles.stepTileActive]}>
                      <AppText
                        variant="label"
                        color={current ? colors.onPrimary : colors.textMuted}
                      >
                        {index + 1}
                      </AppText>
                    </View>
                    <View style={styles.stepCopy}>
                      <AppText variant="bodyStrong" color={current ? colors.text : colors.textMuted}>
                        {step.title}
                      </AppText>
                      <AppText variant="caption" color={colors.textMuted}>
                        {step.body}
                      </AppText>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>

        <View style={[styles.formPanel, wide && styles.formPanelWide]}>
          <Card tone="hero" style={styles.card}>
            <View style={styles.cardHeader}>
              <AppText variant="heading">Your plan</AppText>
              <AppText variant="body" color={colors.textMuted}>
                You can change these later in Settings.
              </AppText>
            </View>

            <Field
              label="Plan name"
              value={name}
              onChangeText={(value) => {
                setName(value);
                if (error) setError(null);
              }}
              placeholder="Spotify Family"
              autoCapitalize="words"
              editable={!createGroupMutation.isPending}
            />

            <Field
              label="Monthly total"
              value={amount}
              onChangeText={(value) => {
                setAmount(value);
                if (error) setError(null);
              }}
              placeholder="16.99"
              keyboardType="decimal-pad"
              editable={!createGroupMutation.isPending}
              helper="The full amount you pay for the plan each month."
              right={
                <AppText variant="caption" color={colors.textMuted} style={styles.suffix}>
                  {currency}
                </AppText>
              }
            />

            <View style={styles.currencyBlock}>
              <AppText variant="caption" color={colors.textMuted}>
                Currency
              </AppText>
              <View style={styles.chips} accessibilityRole="radiogroup">
                {CURRENCY_OPTIONS.map((option) => {
                  const active = option === currency;
                  return (
                    <Pressable
                      key={option}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: active, disabled: createGroupMutation.isPending }}
                      disabled={createGroupMutation.isPending}
                      onPress={() => setCurrency(option)}
                      style={({ pressed }) => [
                        styles.chip,
                        active && styles.chipActive,
                        pressed && styles.chipPressed,
                      ]}
                    >
                      <AppText variant="caption" color={active ? colors.onPrimary : colors.textMuted}>
                        {option}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {error ? (
              <AppText variant="caption" color={colors.danger}>
                {error}
              </AppText>
            ) : null}

            <Button
              title="Create plan"
              icon="arrow-forward"
              loading={createGroupMutation.isPending}
              onPress={() => void handleCreate()}
            />
          </Card>

          <Notice
            plain
            icon="calendar-outline"
            message={`Reminders go out ${DEFAULT_REMINDER_DAYS_BEFORE} days before the due date, then a ${DEFAULT_GRACE_DAYS}-day grace period. Both are editable in Settings.`}
            style={styles.notice}
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxl,
  },
  contentWide: {
    paddingHorizontal: spacing.huge,
  },
  shell: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    gap: spacing.xl,
  },
  shellWide: {
    maxWidth: 1120,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.huge,
  },
  brandPanel: {
    gap: spacing.lg,
  },
  brandPanelWide: {
    flex: 1,
    paddingRight: spacing.huge,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: colors.border,
  },
  wordmark: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  brandCopy: {
    gap: spacing.md,
  },
  headlineWide: {
    maxWidth: 520,
  },
  tagline: {
    maxWidth: 420,
  },
  steps: {
    gap: spacing.lg,
    marginTop: spacing.md,
  },
  step: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  stepDivided: {
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  stepTile: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  stepTileActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  stepCopy: {
    flex: 1,
    gap: 2,
  },
  formPanel: {
    width: '100%',
    gap: spacing.lg,
  },
  formPanelWide: {
    width: 400,
    flexShrink: 0,
  },
  card: {
    gap: spacing.lg,
    padding: spacing.xl,
  },
  cardHeader: {
    gap: spacing.xs,
  },
  suffix: {
    marginLeft: spacing.sm,
  },
  currencyBlock: {
    gap: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipPressed: {
    opacity: 0.8,
  },
  notice: {
    paddingHorizontal: spacing.xs,
  },
});
