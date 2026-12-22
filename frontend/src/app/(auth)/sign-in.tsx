import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CodeField } from '@/components/CodeField';
import { Field } from '@/components/Field';
import { LogoMark } from '@/components/LogoMark';
import { Notice } from '@/components/Notice';
import { Screen } from '@/components/Screen';
import AdaptyAtScale from '@/sections/adapty-at-scale/AdaptyAtScale';
import { useAuth } from '@/lib/auth';
import { APP_NAME } from '@/lib/constants';
import { isSupabaseConfigured } from '@/lib/env';
import { errorMessage } from '@/lib/errors';
import { normalizePhone } from '@/lib/phone';
import { colors, radii, spacing } from '@/lib/theme';

const FEATURES: { icon: keyof typeof Ionicons.glyphMap; title: string; body: string }[] = [
  {
    icon: 'people-outline',
    title: 'Split evenly',
    body: 'Every share worked out to the pesewa, rounding included.',
  },
  {
    icon: 'checkmark-done-outline',
    title: 'See who’s paid',
    body: 'Paid, unpaid and overdue at a glance — no chasing in the chat.',
  },
  {
    icon: 'notifications-outline',
    title: 'Reminders, automatic',
    body: 'A nudge before the due date, then through the grace period.',
  },
];

/** `+233 24 ••• 67` — enough to recognise, not enough to copy. */
function maskPhone(phone: string) {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 6) return phone;
  const head = `${digits.slice(0, 3)}\u00A0${digits.slice(3, 5)}`;
  return `+${head}\u00A0•••\u00A0${digits.slice(-2)}`;
}

export default function SignInScreen() {
  const { user, sendOtp, verifyOtp, devSignIn } = useAuth();
  const { width } = useWindowDimensions();
  const wide = width >= 900;

  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [normalizedPhone, setNormalizedPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [phoneError, setPhoneError] = useState<string>();
  const [emailError, setEmailError] = useState<string>();
  const [codeError, setCodeError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const split = width >= 1180;

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((value) => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  if (user) {
    return <Redirect href="/home" />;
  }

  async function handleSend() {
    const nextPhone = normalizePhone(phone);
    const cleanEmail = email.trim().toLowerCase();
    let valid = true;

    setPhoneError(undefined);
    setEmailError(undefined);
    setFormError(null);

    if (!nextPhone) {
      setPhoneError('Enter a valid Ghana phone number, e.g. 024 123 4567.');
      valid = false;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setEmailError('Enter a valid email address.');
      valid = false;
    }

    if (!valid || !nextPhone) return;

    setLoading(true);
    try {
      await sendOtp(nextPhone, cleanEmail);
      setNormalizedPhone(nextPhone);
      setCode('');
      setCodeError(undefined);
      setStep('code');
      setResendIn(60);
    } catch (caught) {
      setFormError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify() {
    const token = code.trim();

    setCodeError(undefined);
    setFormError(null);

    if (!/^\d{6}$/.test(token)) {
      setCodeError('Enter the 6-digit code from the SMS.');
      return;
    }

    setLoading(true);
    try {
      await verifyOtp(normalizedPhone, token);
    } catch (caught) {
      setFormError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  async function handleDevSignIn() {
    if (!devSignIn) return;
    setFormError(null);
    setLoading(true);
    try {
      await devSignIn();
    } catch (caught) {
      setFormError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  function changeNumber() {
    setStep('phone');
    setCode('');
    setCodeError(undefined);
    setFormError(null);
    setResendIn(0);
  }

  const authForm = (
    <>
          {!isSupabaseConfigured ? (
            <Notice
              tone="warning"
              icon="construct-outline"
              message="Supabase isn’t connected. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to frontend/.env, then restart the app."
            />
          ) : null}

          {step === 'code' ? (
            <Card tone="hero" style={styles.card}>
              <View style={styles.cardHeader}>
                <AppText variant="heading">Enter your code</AppText>
                <AppText variant="body" color={colors.textMuted}>
                  We sent a 6-digit code by SMS to{' '}
                  <AppText variant="bodyStrong" color={colors.text}>
                    {maskPhone(normalizedPhone || phone)}
                  </AppText>
                  .
                </AppText>
              </View>

              <CodeField
                value={code}
                onChangeText={(next) => {
                  setCode(next);
                  if (codeError) setCodeError(undefined);
                  if (formError) setFormError(null);
                }}
                autoFocus
                editable={!loading}
                onSubmitEditing={() => void handleVerify()}
                error={codeError}
                helper="It can take a few seconds to arrive."
              />

              {formError ? (
                <AppText variant="caption" color={colors.danger}>
                  {formError}
                </AppText>
              ) : null}

              <Button
                title="Verify and sign in"
                icon="checkmark-circle-outline"
                loading={loading}
                disabled={!isSupabaseConfigured}
                onPress={() => void handleVerify()}
              />

              <View style={styles.codeActions}>
                <Button
                  title={resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
                  variant="ghost"
                  size="sm"
                  fullWidth={false}
                  disabled={resendIn > 0 || loading}
                  onPress={() => void handleSend()}
                />
                <Button
                  title="Change number"
                  variant="ghost"
                  size="sm"
                  fullWidth={false}
                  disabled={loading}
                  onPress={changeNumber}
                />
              </View>
            </Card>
          ) : (
            <Card tone="hero" style={styles.card}>
              <View style={styles.cardHeader}>
                <AppText variant="heading">Sign in</AppText>
                <AppText variant="body" color={colors.textMuted}>
                  No password. We text you a one-time code.
                </AppText>
              </View>

              <Field
                label="Phone number"
                value={phone}
                onChangeText={(value) => {
                  setPhone(value);
                  if (phoneError) setPhoneError(undefined);
                  if (formError) setFormError(null);
                }}
                placeholder="024 123 4567"
                keyboardType="phone-pad"
                autoComplete="tel"
                textContentType="telephoneNumber"
                editable={!loading}
                returnKeyType="next"
                onSubmitEditing={() => void handleSend()}
                error={phoneError}
                helper="Ghana mobile number — the code arrives by SMS."
              />

              <Field
                label="Email address"
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  if (emailError) setEmailError(undefined);
                  if (formError) setFormError(null);
                }}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                editable={!loading}
                returnKeyType="send"
                onSubmitEditing={() => void handleSend()}
                error={emailError}
                helper="Use the email your plan owner added, so invites match."
              />

              {formError ? (
                <AppText variant="caption" color={colors.danger}>
                  {formError}
                </AppText>
              ) : null}

              <Button
                title="Send code"
                icon="chatbubble-outline"
                loading={loading}
                disabled={!isSupabaseConfigured}
                onPress={() => void handleSend()}
              />
            </Card>
          )}

          <View style={styles.footerRow}>
            <Ionicons name="lock-closed-outline" size={14} color={colors.textFaint} />
            <AppText variant="caption" color={colors.textFaint} style={styles.footerText}>
              Invite only. Ask your plan owner to add your email first.
            </AppText>
          </View>

          {devSignIn ? (
            <Button
              title="Dev sign-in"
              variant="ghost"
              icon="construct-outline"
              loading={loading}
              onPress={() => void handleDevSignIn()}
              style={styles.devButton}
            />
          ) : null}
    </>
  );

  if (split) {
    return (
      <Screen
        contentStyle={styles.splitContent}
        safeStyle={styles.splitSafe}
        edges={['top', 'bottom']}
      >
        <AdaptyAtScale
          aside={
            <View style={styles.asidePanel}>
              <View style={styles.wordmark}>
                <LogoMark size={40} />
                <AppText variant="heading">{APP_NAME}</AppText>
              </View>
              {authForm}
            </View>
          }
        />
      </Screen>
    );
  }

  return (
    <Screen contentStyle={styles.content} edges={['top', 'bottom']}>
      <View style={[styles.padded, wide && styles.paddedWide]}>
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
                See who’s{' '}
                <AppText variant={wide ? 'hero' : 'title'} color={colors.primary}>
                  paid
                </AppText>{' '}
                for the family plan.
              </AppText>
              <AppText variant="body" color={colors.textMuted} style={styles.tagline}>
                Split the monthly cost, track each share and send reminders, without the group chat.
              </AppText>
            </View>

            {wide ? (
              <View style={styles.features}>
                {FEATURES.map((feature, index) => (
                  <View
                    key={feature.title}
                    style={[styles.feature, index > 0 && styles.featureDivided]}
                  >
                    <View style={styles.featureIcon}>
                      <Ionicons name={feature.icon} size={19} color={colors.textMuted} />
                    </View>
                    <View style={styles.featureCopy}>
                      <AppText variant="bodyStrong">{feature.title}</AppText>
                      <AppText variant="caption" color={colors.textMuted}>
                        {feature.body}
                      </AppText>
                    </View>
                  </View>
                ))}
              </View>
            ) : null}
          </View>

          <View style={[styles.formPanel, wide && styles.formPanelWide]}>
            {authForm}
          </View>
        </View>
      </View>

      <AdaptyAtScale />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingHorizontal: 0,
    paddingBottom: 0,
  },
  splitContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 0,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxl,
    backgroundColor: colors.band,
  },
  splitSafe: {
    backgroundColor: colors.band,
  },
  asidePanel: {
    width: '100%',
    gap: spacing.lg,
  },
  padded: {
    width: '100%',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxl,
  },
  paddedWide: {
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
  features: {
    gap: spacing.lg,
    marginTop: spacing.md,
  },
  feature: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  featureDivided: {
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  featureIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
  },
  featureCopy: {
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
  codeActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: -spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  footerText: {
    flex: 1,
  },
  devButton: {
    alignSelf: 'center',
  },
});
