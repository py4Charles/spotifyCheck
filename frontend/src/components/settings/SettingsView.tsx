import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DetailRow } from '@/components/DetailRow';
import { Field } from '@/components/Field';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { APP_NAME } from '@/lib/constants';
import { formatMoney } from '@/lib/format';
import { colors, radii, spacing } from '@/lib/theme';
import type { Group, Viewer } from '@/types';

export type SettingsViewProps = {
  viewer: Viewer;
  group: Group;
  isOwner: boolean;
  appVersion: string;
  name: string;
  onNameChange: (value: string) => void;
  amount: string;
  onAmountChange: (value: string) => void;
  currency: string;
  onCurrencyChange: (value: string) => void;
  graceDays: string;
  onGraceDaysChange: (value: string) => void;
  reminderDays: string;
  onReminderDaysChange: (value: string) => void;
  timezone: string;
  onTimezoneChange: (value: string) => void;
  error: string | null;
  saving: boolean;
  onSave: () => void;
  onEnablePush: () => void;
  pushPending: boolean;
  onSignOut: () => void;
};

export function SettingsView({
  viewer,
  group,
  isOwner,
  appVersion,
  name,
  onNameChange,
  amount,
  onAmountChange,
  currency,
  onCurrencyChange,
  graceDays,
  onGraceDaysChange,
  reminderDays,
  onReminderDaysChange,
  timezone,
  onTimezoneChange,
  error,
  saving,
  onSave,
  onEnablePush,
  pushPending,
  onSignOut,
}: SettingsViewProps) {
  const { width } = useWindowDimensions();
  const wide = width >= 900;

  return (
    <Screen contentStyle={styles.content}>
      <PageHeader
        title="Settings"
        subtitle={isOwner ? 'Your plan, reminders and account' : 'Your reminders and account'}
      />

      <View style={[styles.columns, wide && styles.columnsWide]}>
        <View style={styles.mainColumn}>
          <View style={styles.section}>
            <SectionHeader title="Plan" />
            {isOwner ? (
              <Card tone="hero" style={styles.formCard}>
                <View style={styles.cardHeader}>
                  <AppText variant="heading">Your plan</AppText>
                  <AppText variant="body" color={colors.textMuted}>
                    Changes apply to new cycles. Past cycles keep their original split.
                  </AppText>
                </View>

                <Field
                  label="Plan name"
                  value={name}
                  onChangeText={onNameChange}
                  placeholder="Spotify Family"
                  autoCapitalize="words"
                  editable={!saving}
                />

                <Field
                  label="Monthly total"
                  value={amount}
                  onChangeText={onAmountChange}
                  placeholder="16.99"
                  keyboardType="decimal-pad"
                  editable={!saving}
                  helper="The full amount you pay for the plan each month."
                  right={
                    <AppText variant="caption" color={colors.textMuted} style={styles.suffix}>
                      {currency.trim().toUpperCase() || '—'}
                    </AppText>
                  }
                />

                <Field
                  label="Currency"
                  value={currency}
                  onChangeText={onCurrencyChange}
                  placeholder="GHS"
                  autoCapitalize="characters"
                  autoCorrect={false}
                  maxLength={3}
                  editable={!saving}
                  helper="Three-letter currency code."
                />

                <View style={styles.ruleBlock}>
                  <View style={styles.rowFields}>
                    <Field
                      label="Grace days"
                      value={graceDays}
                      onChangeText={onGraceDaysChange}
                      keyboardType="number-pad"
                      editable={!saving}
                      containerStyle={styles.rowField}
                    />
                    <Field
                      label="Remind before"
                      value={reminderDays}
                      onChangeText={onReminderDaysChange}
                      keyboardType="number-pad"
                      editable={!saving}
                      containerStyle={styles.rowField}
                    />
                  </View>
                  <AppText variant="caption" color={colors.textFaint}>
                    Reminders go out this many days before the due date. After the due date, a
                    share has this many grace days before it counts as overdue.
                  </AppText>
                </View>

                <Field
                  label="Timezone"
                  value={timezone}
                  onChangeText={onTimezoneChange}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!saving}
                  helper="IANA timezone, e.g. Africa/Accra."
                />

                {error ? (
                  <AppText variant="caption" color={colors.danger}>
                    {error}
                  </AppText>
                ) : null}

                <Button
                  title="Save changes"
                  icon="checkmark"
                  loading={saving}
                  onPress={onSave}
                />
              </Card>
            ) : (
              <Card tone="hero" style={styles.memberHero}>
                <View style={styles.heroTop}>
                  <AppText variant="label" color={colors.textMuted}>
                    Plan total
                  </AppText>
                  <Ionicons name="wallet-outline" size={18} color={colors.textMuted} />
                </View>

                <View style={styles.heroAmount}>
                  <AppText
                    variant="hero"
                    color={colors.primary}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.6}
                  >
                    {formatMoney(group.plan_cost_cents, group.currency)}
                  </AppText>
                  <AppText variant="body" color={colors.textMuted}>
                    {group.name} · a month
                  </AppText>
                </View>

                <View style={styles.heroRows}>
                  <DetailRow
                    label="Grace period"
                    value={`${group.grace_days} ${group.grace_days === 1 ? 'day' : 'days'}`}
                  />
                  <DetailRow
                    label="Reminder"
                    value={`${group.reminder_days_before} ${group.reminder_days_before === 1 ? 'day' : 'days'} before due`}
                  />
                  <DetailRow label="Timezone" value={group.timezone} last />
                </View>
              </Card>
            )}
          </View>
        </View>

        <View style={[styles.sideColumn, wide && styles.sideColumnWide]}>
          <View style={styles.section}>
            <SectionHeader title="Notifications" />
            <Card style={styles.notificationCard}>
              <View style={styles.notificationCopy}>
                <View style={styles.notificationIcon}>
                  <Ionicons name="notifications-outline" size={20} color={colors.primary} />
                </View>
                <View style={styles.notificationText}>
                  <AppText variant="bodyStrong">Payment reminders</AppText>
                  <AppText variant="caption" color={colors.textMuted}>
                    A push before the due date, on the day, and once a day while a share is
                    overdue.
                  </AppText>
                </View>
              </View>
              <Button
                title="Enable on this device"
                variant="secondary"
                icon="phone-portrait-outline"
                loading={pushPending}
                onPress={onEnablePush}
              />
            </Card>
          </View>

          <View style={styles.section}>
            <SectionHeader title="Account" />
            <Card style={styles.rows}>
              <DetailRow label="Email" value={viewer.email} />
              <DetailRow label="Role" value={isOwner ? 'Plan owner' : 'Member'} />
              <DetailRow label="App version" value={`${APP_NAME} ${appVersion}`} last />
            </Card>
          </View>

          <Button
            title="Sign out"
            variant="danger"
            icon="log-out-outline"
            onPress={onSignOut}
          />

          <AppText variant="caption" color={colors.textFaint} align="center" style={styles.footer}>
            {APP_NAME} doesn’t connect to Spotify billing. The plan owner records each payment 
            manually.
          </AppText>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 960,
    alignSelf: 'center',
    paddingTop: spacing.sm,
  },
  columns: {
    gap: spacing.xl,
  },
  columnsWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xl,
  },
  mainColumn: {
    flex: 1,
    minWidth: 0,
  },
  sideColumn: {
    gap: spacing.xl,
  },
  sideColumnWide: {
    width: 340,
    flexShrink: 0,
  },
  section: {
    gap: spacing.md,
  },
  formCard: {
    gap: spacing.lg,
    padding: spacing.xl,
  },
  cardHeader: {
    gap: spacing.xs,
  },
  suffix: {
    marginLeft: spacing.sm,
  },
  ruleBlock: {
    gap: spacing.sm,
  },
  rowFields: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  rowField: {
    flex: 1,
  },
  memberHero: {
    gap: spacing.lg,
    padding: spacing.xl,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  heroAmount: {
    gap: 2,
  },
  heroRows: {
    paddingTop: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  rows: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.lg,
  },
  notificationCard: {
    gap: spacing.lg,
    padding: spacing.xl,
  },
  notificationCopy: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  notificationIcon: {
    width: 46,
    height: 46,
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationText: {
    flex: 1,
    gap: 3,
  },
  footer: {
    marginTop: -spacing.sm,
  },
});
