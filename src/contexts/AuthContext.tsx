import React, { createContext, useCallback, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Profile } from '../types/database';
import { toast } from 'sonner';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const normalizeProfile = (raw: Record<string, unknown>, fallbackEmail = ''): Profile => {
    const email = String(raw.email || fallbackEmail || '');
    const username = String(raw.username || (email ? email.split('@')[0] : 'learner'));
    const points = Number(raw.points ?? raw.total_xp ?? 0);
    const totalXp = Number(raw.total_xp ?? raw.points ?? 0);
    return {
      id: String(raw.id || ''),
      name: String(raw.name || username),
      email,
      username,
      role: (raw.role as Profile['role']) || 'student',
      level: Number(raw.level ?? 1),
      points: Number.isFinite(points) ? points : 0,
      total_xp: Number.isFinite(totalXp) ? totalXp : 0,
      streak: Number(raw.streak ?? 0),
      last_login: (raw.last_login as string | null) ?? null,
      last_activity_date: (raw.last_activity_date as string | null) ?? null,
      avatar_url: String(raw.avatar_url || ''),
      bio: String(raw.bio || ''),
      skills: Array.isArray(raw.skills) ? (raw.skills as string[]) : [],
      banned: Boolean(raw.banned),
      leaderboard_opt_in: raw.leaderboard_opt_in !== false,
      profile_public: raw.profile_public !== false,
      created_at: String(raw.created_at || new Date().toISOString()),
      updated_at: String(raw.updated_at || new Date().toISOString()),
    };
  };

  const loadProfile = useCallback(async (userId: string, fallbackEmail = '') => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error || !data) {
        setProfile(null);
        return;
      }

      const normalized = normalizeProfile(data as Record<string, unknown>, fallbackEmail);

      if (normalized.banned) {
        toast.error('Your account has been suspended by an administrator.');
        await supabase.auth.signOut();
        setProfile(null);
        setSession(null);
        setUser(null);
        return;
      }

      setProfile(normalized);

      // Trigger daily login / streak evaluation safely in background
      supabase.rpc('update_streak').then(({ data: streakRes }) => {
        if (streakRes && typeof streakRes === 'object' && 'daily_xp_awarded' in streakRes) {
          const awarded = Number((streakRes as { daily_xp_awarded?: number }).daily_xp_awarded || 0);
          if (awarded > 0) {
            toast.success(`Daily login bonus: +${awarded} XP`);
          }
        }
      });
    } catch {
      setProfile(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user?.id) {
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      if (data) setProfile(normalizeProfile(data as Record<string, unknown>, user.email));
    }
  }, [user?.id, user?.email]);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(async ({ data: { session: currentSession } }) => {
      if (!mounted) return;
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      if (currentSession?.user) {
        await loadProfile(currentSession.user.id, currentSession.user.email ?? '');
      }
      if (mounted) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        await loadProfile(nextSession.user.id, nextSession.user.email ?? '');
      } else {
        setProfile(null);
      }
      if (mounted) setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setSession(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, session, profile, loading, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}
