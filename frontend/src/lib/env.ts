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
 * App mode switch.
 *
 * Set EXPO_PUBLIC_APP_MODE in frontend/.env to `development` or `production`.
 * Unset means "follow the build": development in a dev build, production
 * otherwise. Values are inlined at bundle time, so restart the dev server (or
 * reload the app) after changing it.
 *
 * `EXPO_PUBLIC_` values are visible in the shipped bundle, so this only controls
 * behavior, never secrets.
 */
export type AppMode = 'development' | 'production';

const APP_MODE_RAW = (process.env.EXPO_PUBLIC_APP_MODE ?? '').trim().toLowerCase();

const IS_DEV_BUILD = typeof __DEV__ !== 'undefined' && __DEV__;

export const APP_MODE: AppMode =
  APP_MODE_RAW === 'production' || APP_MODE_RAW === 'prod'
    ? 'production'
    : APP_MODE_RAW === 'development' || APP_MODE_RAW === 'dev'
      ? 'development'
      : IS_DEV_BUILD
        ? 'development'
        : 'production';

/** True when the app runs in development mode (EXPO_PUBLIC_APP_MODE=development). */
export function isDevMode(): boolean {
  return APP_MODE === 'development';
}

/** True when the app runs in production mode (EXPO_PUBLIC_APP_MODE=production). */
export function isProdMode(): boolean {
  return APP_MODE === 'production';
}

/**
 * Phone number configured as a Supabase test number, e.g. +233200000000.
 */
export const DEV_PHONE = process.env.EXPO_PUBLIC_DEV_PHONE ?? '';

/** The fixed code you set for that test number in the Supabase dashboard. */
export const DEV_OTP = process.env.EXPO_PUBLIC_DEV_OTP ?? '';

/** When 'true', the app signs in with the dev account automatically on launch. */
export const DEV_AUTOLOGIN =
  (process.env.EXPO_PUBLIC_DEV_AUTOLOGIN ?? '').toLowerCase() === 'true';

/**
 * Development-only sign-in bypass.
 *
 * Lets you open the app straight into a real signed-in session without typing a
 * phone number and waiting for an SMS. It signs in with Supabase's test phone
 * number feature (a fixed OTP, no SMS sent), so you get a genuine JWT and all
 * data / row-level security works exactly as in production.
 *
 * Requires BOTH a dev build (__DEV__) and development mode, so a release build
 * can never enable it even if EXPO_PUBLIC_APP_MODE is misconfigured. Credentials
 * live in .env (gitignored), never in source.
 */
export const isDevLoginEnabled =
  IS_DEV_BUILD && isDevMode() && Boolean(DEV_PHONE && DEV_OTP);
