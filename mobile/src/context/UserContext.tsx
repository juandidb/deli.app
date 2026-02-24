import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User as SupabaseAuthUser } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from '../services/supabaseClient';

export type User = {
  id: string;
  email: string;
  role?: string;
  deliveryAddress?: string | null;
  phoneNumber?: string | null;
};

type UserContextType = {
  user: User | null;
  loading: boolean;
  login: (user: User) => void;
  logout: () => Promise<void>;
  setUser: (user: User | null) => void;
};

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setLoading(false);
      return;
    }

    const sb = getSupabaseClient();
    let cancelled = false;

    // Check existing session
    sb.auth.getSession().then(({ data: { session } }) => {
      if (cancelled) return;
      if (session?.user) {
        const u = session.user;
        setUser({ id: u.id, email: u.email ?? '' });
        // Fetch profile
        sb.from('profiles')
          .select('role, delivery_address, phone_number')
          .eq('id', u.id)
          .maybeSingle()
          .then(({ data }) => {
            if (cancelled || !data) return;
            setUser((prev) =>
              prev
                ? {
                    ...prev,
                    role: data.role ?? undefined,
                    deliveryAddress: data.delivery_address,
                    phoneNumber: data.phone_number,
                  }
                : prev
            );
          });
      }
      setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = sb.auth.onAuthStateChange((_event, session) => {
      if (cancelled) return;
      if (session?.user) {
        const u = session.user;
        setUser({ id: u.id, email: u.email ?? '' });
        // Fetch profile (role, address, phone) on every auth change
        sb.from('profiles')
          .select('role, delivery_address, phone_number')
          .eq('id', u.id)
          .maybeSingle()
          .then(({ data }) => {
            if (cancelled || !data) return;
            setUser((prev) =>
              prev
                ? {
                    ...prev,
                    role: data.role ?? undefined,
                    deliveryAddress: data.delivery_address,
                    phoneNumber: data.phone_number,
                  }
                : prev
            );
          });
      } else {
        setUser(null);
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const login = (u: User) => setUser(u);

  const logout = async () => {
    if (isSupabaseConfigured()) {
      await getSupabaseClient().auth.signOut();
    }
    setUser(null);
  };

  return (
    <UserContext.Provider value={{ user, loading, login, logout, setUser }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error('useUser must be used within UserProvider');
  return ctx;
}
