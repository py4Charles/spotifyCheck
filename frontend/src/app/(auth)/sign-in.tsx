import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { useAuth } from '@/lib/auth';
import { APP_NAME } from '@/lib/constants';
import { isSupabaseConfigured } from '@/lib/env';
import { errorMessage } from '@/lib/errors';
import { normalizePhone } from '@/lib/phone';
import { colors, radii, spacing } from '@/lib/theme';

export default function SignInScreen() {
  const { user, sendOtp, verifyOtp } = useAuth();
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

  function changeNumber() {
    setStep('phone');
    setCode('');
    setCodeError(undefined);
    setFormError(null);
    setResendIn(0);
  }

  return (
    <Screen contentStyle={styles.content} edges={['top', 'bottom']}>
      <View style={styles.brand}>
        <View style={styles.logo}>
          <Ionicons name="musical-notes" size={34} color={colors.background} />
        </View>
        <AppText variant="hero" align="center">
          {APP_NAME}
        </AppText>
        <AppText variant="body" color={colors.textMuted} align="center" style={styles.tagline}>
          The calm way to track your shared Spotify plan payments.
        </AppText>
      </View>

      {!isSupabaseConfigured ? (
        <Card style={styles.warningCard}>
          <AppText variant="bodyStrong" color={colors.warning}>
            Supabase is not connected
          </AppText>
          <AppText variant="caption" color={colors.textMuted}>
            Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to frontend/.env, then
            restart the app.
          </AppText>
        </Card>
      ) : null}

      {step === 'code' ? (
        <Card style={styles.card}>
          <View style={styles.icon}>
            <Ionicons name="chatbubble-ellipses-outline" size={26} color={colors.primary} />
          </View>
          <View style={styles.cardHeader}>
            <AppText variant="heading">Enter your code</AppText>
            <AppText variant="body" color={colors.textMuted}>
              We sent a 6-digit code by SMS to{' '}
              <AppText variant="bodyStrong" color={colors.text}>
                {phone.trim()}
              </AppText>
              .
            </AppText>
          </View>
          <Field
            label="6-digit code"
            value={code}
            onChangeText={(value) => {
              setCode(value.replace(/\D/g, '').slice(0, 6));
              if (codeError) setCodeError(undefined);
              if (formError) setFormError(null);
            }}
            placeholder="123456"
            keyboardType="number-pad"
            autoComplete="sms-otp"
            textContentType="oneTimeCode"
            maxLength={6}
            autoFocus
            editable={!loading}
            returnKeyType="done"
            onSubmitEditing={() => void handleVerify()}
            error={codeError}
            style={styles.codeInput}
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
        <Card style={styles.card}>
          <View style={styles.cardHeader}>
            <AppText variant="heading">Sign in</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              We&apos;ll text you a one-time code. No password needed.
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
            helper="Ghana mobile number. The code arrives by SMS."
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
            helper="Use the email your plan owner added so your invites match."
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

      <AppText variant="caption" color={colors.textFaint} align="center" style={styles.footer}>
        Invite-only. Payments are recorded manually by the plan owner.
      </AppText>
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
  brand: {
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  logo: {
    width: 74,
    height: 74,
    borderRadius: radii.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
    transform: [{ rotate: '-6deg' }],
  },
  tagline: {
    maxWidth: 290,
  },
  card: {
    gap: spacing.lg,
  },
  cardHeader: {
    gap: spacing.xs,
  },
  warningCard: {
    gap: spacing.sm,
    borderColor: colors.warning,
    backgroundColor: colors.warningSoft,
  },
  icon: {
    width: 54,
    height: 54,
    borderRadius: radii.lg,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeInput: {
    letterSpacing: 8,
    textAlign: 'center',
  },
  codeActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  footer: {
    marginTop: spacing.sm,
  },
});
