import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Field } from '@/components/Field';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';
import { PotBar } from '@/components/PotBar';
import { Screen } from '@/components/Screen';
import { formatMoney, parseMoneyToCents } from '@/lib/format';
import { colors, radii, spacing } from '@/lib/theme';
import type { Group, GroupMember } from '@/types';

export type NewCycleViewProps = {
  group: Group;
  members: GroupMember[];
  membersLoading: boolean;
  label: string;
  onLabelChange: (value: string) => void;
  periodStart: string;
  onPeriodStartChange: (value: string) => void;
  periodEnd: string;
  onPeriodEndChange: (value: string) => void;
  dueDate: string;
  onDueDateChange: (value: string) => void;
  amount: string;
  onAmountChange: (value: string) => void;
  error: string | null;
  creating: boolean;
  onBack: () => void;
  onCreate: () => void;
};

export function NewCycleView({
  group,
  members,
  membersLoading,
  label,
  onLabelChange,
  periodStart,
  onPeriodStartChange,
  periodEnd,
  onPeriodEndChange,
  dueDate,
  onDueDateChange,
  amount,
  onAmountChange,
  error,
  creating,
  onBack,
  onCreate,
}: NewCycleViewProps) {
  const { width } = useWindowDimensions();
  const wide = width >= 900;

  const totalCents = parseMoneyToCents(amount);
  const count = members.length;
  const shareCents = totalCents && count > 0 ? Math.floor(totalCents / count) : 0;
  const remainder = totalCents && count > 0 ? totalCents % count : 0;

  return (
    <Screen
      contentStyle={[styles.content, wide && styles.contentWide]}
      edges={wide ? ['top', 'bottom'] : ['top']}
    >
      <View style={[styles.shell, wide && styles.shellWide]}>
        {wide ? (
          <View style={styles.introPanel}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={onBack}
              hitSlop={8}
              style={({ pressed }) => [styles.backLink, pressed && styles.pressed]}
            >
              <Ionicons name="chevron-back" size={18} color={colors.textMuted} />
              <AppText variant="caption" color={colors.textMuted}>
                Back
              </AppText>
            </Pressable>

            <View style={styles.brandCopy}>
              <AppText variant="hero" accessibilityRole="header" style={styles.headlineWide}>
                New cycle
              </AppText>
              <AppText variant="body" color={colors.textMuted} style={styles.tagline}>
                Start a billing cycle for {group.name}. Each share is worked out from the total
                and due on the date you choose.
              </AppText>
            </View>

            <View style={styles.previewWide}>
              <SplitPreview
                group={group}
                count={count}
                loading={membersLoading}
                totalCents={totalCents}
                shareCents={shareCents}
                remainder={remainder}
                prominent
              />
            </View>
          </View>
        ) : null}

        <View style={[styles.formPanel, wide && styles.formPanelWide]}>
          {!wide ? <PageHeader title="New cycle" subtitle={group.name} showBack /> : null}

          <Card tone="hero" style={styles.card}>
            <View style={styles.cardHeader}>
              <AppText variant="heading">Cycle details</AppText>
              <AppText variant="caption" color={colors.textMuted}>
                Prefilled from your plan — change anything that differs this month.
              </AppText>
            </View>

            <Field
              label="Cycle label"
              value={label}
              onChangeText={onLabelChange}
              placeholder="November 2026"
              autoCapitalize="words"
              editable={!creating}
            />

            <View style={styles.rowFields}>
              <Field
                label="Period start"
                value={periodStart}
                onChangeText={onPeriodStartChange}
                placeholder="2026-11-01"
                keyboardType="numbers-and-punctuation"
                helper="YYYY-MM-DD"
                editable={!creating}
                containerStyle={styles.rowField}
              />
              <Field
                label="Period end"
                value={periodEnd}
                onChangeText={onPeriodEndChange}
                placeholder="2026-11-30"
                keyboardType="numbers-and-punctuation"
                helper="YYYY-MM-DD"
                editable={!creating}
                containerStyle={styles.rowField}
              />
            </View>

            <Field
              label="Due date"
              value={dueDate}
              onChangeText={onDueDateChange}
              placeholder="2026-11-05"
              keyboardType="numbers-and-punctuation"
              helper="YYYY-MM-DD. When members should pay their share."
              editable={!creating}
            />

            <Field
              label="Total for this cycle"
              value={amount}
              onChangeText={onAmountChange}
              placeholder="16.99"
              keyboardType="decimal-pad"
              editable={!creating}
              helper={`Prefilled from your plan total of ${formatMoney(group.plan_cost_cents, group.currency)}.`}
              right={
                <AppText variant="caption" color={colors.textMuted} style={styles.suffix}>
                  {group.currency}
                </AppText>
              }
            />

            {!wide ? (
              <SplitPreview
                group={group}
                count={count}
                loading={membersLoading}
                totalCents={totalCents}
                shareCents={shareCents}
                remainder={remainder}
              />
            ) : null}

            <Notice
              plain
              icon="checkmark-circle-outline"
              message="Your own share is marked paid automatically. Past cycles keep their original split."
            />

            {error ? (
              <AppText variant="caption" color={colors.danger}>
                {error}
              </AppText>
            ) : null}

            <Button
              title="Create cycle"
              icon="checkmark"
              loading={creating}
              onPress={onCreate}
            />
          </Card>
        </View>
      </View>
    </Screen>
  );
}

function SplitPreview({
  group,
  count,
  loading,
  totalCents,
  shareCents,
  remainder,
  prominent = false,
}: {
  group: Group;
  count: number;
  loading: boolean;
  totalCents: number | null;
  shareCents: number;
  remainder: number;
  prominent?: boolean;
}) {
  if (loading) {
    return (
      <View
        style={[styles.preview, !prominent && styles.previewInCard]}
        accessible
        accessibilityLabel="Loading members"
        accessibilityState={{ busy: true }}
      >
        <View style={[styles.skeletonBar, styles.skeletonLabel]} />
        <View
          style={[
            styles.skeletonBar,
            prominent ? styles.skeletonAmountWide : styles.skeletonAmount,
          ]}
        />
        <View style={[styles.skeletonBar, styles.skeletonTrack]} />
      </View>
    );
  }

  if (count === 0) {
    return (
      <View style={[styles.preview, !prominent && styles.previewInCard]}>
        <AppText variant="bodyStrong">Add members to split this cycle</AppText>
        <AppText variant="caption" color={colors.textMuted}>
          Go to Members and add everyone on the plan first, then come back to start the cycle.
        </AppText>
      </View>
    );
  }

  if (totalCents === null) {
    return (
      <View style={[styles.preview, !prominent && styles.previewInCard]}>
        <AppText variant="bodyStrong">
          Split evenly between {count} {count === 1 ? 'person' : 'people'}
        </AppText>
        <AppText variant="caption" color={colors.textMuted}>
          Enter the cycle total above to see what each person pays.
        </AppText>
      </View>
    );
  }

  return (
    <View style={[styles.preview, !prominent && styles.previewInCard]}>
      <AppText variant="caption" color={colors.textMuted}>
        {remainder > 0
          ? `Split evenly between ${count} ${count === 1 ? 'person' : 'people'}, about`
          : `Split evenly between ${count} ${count === 1 ? 'person' : 'people'}`}
      </AppText>
      <AppText
        variant={prominent ? 'hero' : 'title'}
        color={colors.primary}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
      >
        {formatMoney(shareCents, group.currency)} each
      </AppText>
      <PotBar segments={membersSegments(count)} height={prominent ? 12 : 8} />
      {remainder > 0 ? (
        <AppText variant="caption" color={colors.textFaint}>
          Leftover cents go one each to the earliest members.
        </AppText>
      ) : null}
    </View>
  );
}

function membersSegments(count: number) {
  return Array.from({ length: count }, () => 'unpaid' as const);
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  contentWide: {
    paddingHorizontal: spacing.huge,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxl,
  },
  shell: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    gap: spacing.lg,
  },
  shellWide: {
    maxWidth: 1120,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.huge,
  },
  introPanel: {
    flex: 1,
    gap: spacing.lg,
    paddingRight: spacing.huge,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: colors.border,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    alignSelf: 'flex-start',
    minHeight: 44,
    marginLeft: -spacing.sm,
    paddingRight: spacing.sm,
  },
  pressed: {
    opacity: 0.7,
  },
  brandCopy: {
    gap: spacing.md,
  },
  headlineWide: {
    maxWidth: 520,
  },
  tagline: {
    maxWidth: 440,
  },
  previewWide: {
    marginTop: spacing.sm,
    paddingTop: spacing.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  formPanel: {
    width: '100%',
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
  rowFields: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  rowField: {
    flex: 1,
  },
  suffix: {
    marginLeft: spacing.sm,
  },
  preview: {
    gap: spacing.sm,
  },
  previewInCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
  },
  skeletonBar: {
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
  },
  skeletonLabel: {
    width: 180,
    height: 12,
  },
  skeletonAmount: {
    width: 150,
    height: 26,
  },
  skeletonAmountWide: {
    width: 200,
    height: 40,
  },
  skeletonTrack: {
    height: 8,
    alignSelf: 'stretch',
  },
});
