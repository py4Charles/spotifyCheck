import type { Session, User } from '@supabase/supabase-js';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { AppState } from 'react-native';

import { DEV_AUTOLOGIN, DEV_OTP, DEV_PHONE, isDevLoginEnabled } from './env';
import { supabase } from './supabase';

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  initializing: boolean;
  sendOtp: (phone: string, email: string) => Promise<void>;
  verifyOtp: (phone: string, token: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Dev-only: sign in with the configured test account. Null in production. */
  devSignIn: (() => Promise<void>) | null;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setInitializing(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setInitializing(false);
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        supabase.auth.startAutoRefresh();
      } else {
        supabase.auth.stopAutoRefresh();
      }
    });

    return () => subscription.remove();
  }, []);

  const sendOtp = useCallback(async (phone: string, email: string) => {
    const { error } = await supabase.auth.signInWithOtp({
      phone,
      options: {
        shouldCreateUser: true,
        data: { email: email.trim().toLowerCase() },
      },
    });
    if (error) throw new Error(error.message);
  }, []);

  const verifyOtp = useCallback(async (phone: string, token: string) => {
    const { error } = await supabase.auth.verifyOtp({
      phone,
      token,
      type: 'sms',
    });
    if (error) throw new Error(error.message);
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  }, []);

  const devSignIn = useCallback(async () => {
    if (!isDevLoginEnabled) return;
    const { error } = await supabase.auth.verifyOtp({
      phone: DEV_PHONE,
      token: DEV_OTP,
      type: 'sms',
    });
    if (error) throw new Error(error.message);
  }, []);

  // Dev-only: sign in automatically on launch when there is no session yet.
  const autoLoginTried = useRef(false);
  useEffect(() => {
    if (!isDevLoginEnabled || !DEV_AUTOLOGIN) return;
    if (initializing || session || autoLoginTried.current) return;
    autoLoginTried.current = true;
    devSignIn().catch((caught) => {
      console.warn('[dev] auto sign-in failed:', caught);
    });
  }, [initializing, session, devSignIn]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      initializing,
      sendOtp,
      verifyOtp,
      signOut,
      devSignIn: isDevLoginEnabled ? devSignIn : null,
    }),
    [initializing, session, sendOtp, verifyOtp, signOut, devSignIn],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
