import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

import { APP_MODE, SUPABASE_ANON_KEY, SUPABASE_URL } from './env';

export const supabase = createClient(
  SUPABASE_URL || 'https://placeholder.supabase.co',
  SUPABASE_ANON_KEY || 'placeholder-anon-key',
  {
    auth: {
      storage: AsyncStorage,
      // Keep sessions isolated per app mode so a dev-mode session never persists
      // into production mode (and vice versa).
      storageKey: `spoticheck-${APP_MODE}-auth`,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      flowType: 'pkce',
    },
  },
);
