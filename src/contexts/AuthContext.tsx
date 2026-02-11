import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Profile } from '../lib/database.types';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, profileData: Omit<Profile, 'id' | 'created_at'>) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const loadingRef = useRef<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    setLoading(true);
    loadingRef.current = true;
    setError(null);

    const initAuth = async () => {
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          throw sessionError;
        }

        setUser(session?.user ?? null);
        if (session?.user) {
          await loadProfile(session.user.id);
        } else {
          setLoading(false);
          loadingRef.current = false;
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
        setError(err instanceof Error ? err.message : 'Failed to initialize authentication');
        setUser(null);
        setProfile(null);
        setLoading(false);
        loadingRef.current = false;
      }
    };

    // Set a timeout to prevent infinite loading. Use a ref to read latest loading state.
    timeoutId = setTimeout(() => {
      if (loadingRef.current) {
        setError('Connection timeout. Please check your internet connection.');
        setLoading(false);
        loadingRef.current = false;
      }
    }, 5000); // 5 second timeout

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      (async () => {
        setUser(session?.user ?? null);
        if (session?.user) {
          await loadProfile(session.user.id);
        } else {
          setProfile(null);
          setLoading(false);
          loadingRef.current = false;
        }
      })();
    });

    return () => {
      clearTimeout(timeoutId);
      subscription.unsubscribe();
    };
  }, []);

  const loadProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) throw error;
      setProfile(data);
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        console.error('Supabase signIn error object:', error);
        throw new Error(error.message ?? JSON.stringify(error));
      }
      return data;
    } catch (err) {
      console.error('signIn caught error:', err);
      throw err instanceof Error ? err : new Error('Unknown signIn error');
    }
  };

  const signUp = async (
    email: string,
    password: string,
    profileData: Omit<Profile, 'id' | 'created_at'>
  ) => {
    try {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) {
        console.error('Supabase signUp error object:', error);
        throw new Error(error.message ?? JSON.stringify(error));
      }

      if (!data.user) throw new Error('User creation failed');

      // const { error: profileError } = await supabase
      //   .from('profiles')
      //   .insert({
      //     id: data.user.id,
      //     ...profileData,
      //   });

      if (profileError) {
        console.error('Profile insert error:', profileError);
        throw profileError;
      }
    } catch (err) {
      console.error('signUp caught error:', err);
      throw err instanceof Error ? err : new Error('Unknown signup error');
    }
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, error, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
