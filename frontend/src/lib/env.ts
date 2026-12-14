import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra ?? {};

export const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL ?? (extra.supabaseUrl as string | undefined) ?? '';

export const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ??
  (extra.supabaseAnonKey as string | undefined) ??
  '';

export const EAS_PROJECT_ID =
  (Constants.expoConfig?.extra?.eas?.projectId as string | undefined) ??
  ((Constants as unknown as { easConfig?: { projectId?: string } }).easConfig?.projectId ??
    undefined);

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/**
 * Development-only sign-in bypass.
 *
 * Lets you open the app straight into a real signed-in session without typing a
 * phone number and waiting for an SMS. It signs in with Supabase's test phone
 * number feature (a fixed OTP, no SMS sent), so you get a genuine JWT and all
 * data / row-level security works exactly as in production.
 *
 * This is gated on __DEV__, so it is stripped from release builds and can never
 * run for a real user. Credentials live in .env (gitignored), never in source.
 */
const IS_DEV = typeof __DEV__ !== 'undefined' && __DEV__;

/** Phone number configured as a Supabase test number, e.g. +233200000000. */
export const DEV_PHONE = process.env.EXPO_PUBLIC_DEV_PHONE ?? '';

/** The fixed code you set for that test number in the Supabase dashboard. */
export const DEV_OTP = process.env.EXPO_PUBLIC_DEV_OTP ?? '';

/** When 'true', the app signs in with the dev account automatically on launch. */
export const DEV_AUTOLOGIN =
  (process.env.EXPO_PUBLIC_DEV_AUTOLOGIN ?? '').toLowerCase() === 'true';

/** True only in a dev build with dev credentials present. */
export const isDevLoginEnabled = IS_DEV && Boolean(DEV_PHONE && DEV_OTP);
