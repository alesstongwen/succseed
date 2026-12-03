import { useEffect, useState } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabaseClient';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  // True when startup is taking unusually long (backend slow or unreachable).
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    // If the backend is unreachable, getSession() can keep retrying in the background
    // for a long time. Never leave the user on a bare spinner: flag "slow" after 4s and
    // fall through to the normal screens after 10s. If the session resolves later, the
    // listeners below still pick it up, so the app recovers on its own.
    const slowTimer = setTimeout(() => setSlow(true), 4000);
    const giveUpTimer = setTimeout(() => setLoading(false), 10000);
    const startupDone = () => {
      clearTimeout(slowTimer);
      clearTimeout(giveUpTimer);
      setSlow(false);
      setLoading(false);
    };

    supabase.auth.getSession()
      .then(({ data: { session } }) => {
        setSession(session);
        setUser(session?.user ?? null);
      })
      .catch(() => {})
      .finally(startupDone);

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
    });

    // Re-check session when the PWA becomes visible again — handles the case where
    // the user clicked a magic link (opens in browser), then switches back to the
    // installed PWA. The browser tab already wrote the session to localStorage so
    // a fresh getSession() picks it up immediately.
    function handleVisibility() {
      if (document.visibilityState === 'visible') {
        supabase.auth.getSession().then(({ data: { session } }) => {
          setSession(session);
          setUser(session?.user ?? null);
        }).catch(() => {});
      }
    }
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearTimeout(slowTimer);
      clearTimeout(giveUpTimer);
      subscription.unsubscribe();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const signOut = () => supabase.auth.signOut();

  return { user, session, loading, slow, signOut };
}
