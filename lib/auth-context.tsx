'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from './supabase';

type User = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'Admin' | 'Trainer' | 'Member';
  roleId: string;
};

type AuthContextType = {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkUser();
  }, []);

  async function checkUser() {
    try {
      const sessionUser = sessionStorage.getItem('gym_user');
      if (sessionUser) {
        setUser(JSON.parse(sessionUser));
      }
    } catch (error) {
      console.error('Error checking user:', error);
    } finally {
      setLoading(false);
    }
  }

  async function signIn(email: string, password: string) {
    // Use Supabase Auth to sign in (handles password verification and session)
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data || !data.user) {
      throw new Error('Invalid credentials');
    }

    // Now that the user has an auth session, query the `users` profile row by auth id
    const userId = data.user.id;
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select(`
        id,
        email,
        first_name,
        last_name,
        role_id,
        roles:role_id (name)
      `)
      .eq('id', userId)
      .maybeSingle();

    if (profileError || !profile) {
      // If profile not found, still allow sign-in but provide minimal fields
      const minimalUser: User = {
        id: userId,
        email: data.user.email || email,
        firstName: '',
        lastName: '',
        role: 'Member',
        roleId: '',
      };
      sessionStorage.setItem('gym_user', JSON.stringify(minimalUser));
      setUser(minimalUser);
      // profile missing — return without value
      return;
    }

    const userData = profile as any;
    const userObj: User = {
      id: userData.id,
      email: userData.email,
      firstName: userData.first_name,
      lastName: userData.last_name,
      role: userData.roles?.name || 'Member',
      roleId: userData.role_id,
    };

    sessionStorage.setItem('gym_user', JSON.stringify(userObj));
    setUser(userObj);
    return;
  }

  async function signOut() {
    // Clear Supabase session and local state
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('Error signing out from Supabase:', err);
    }
    sessionStorage.removeItem('gym_user');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut }}>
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