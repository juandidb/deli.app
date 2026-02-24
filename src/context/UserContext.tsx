import { createContext, useContext, useEffect, useState } from 'react';
import type { User as SupabaseAuthUser } from '@supabase/supabase-js';
import { getSupabaseClient } from '../services/supabaseClient';

const PROFILE_COLUMNS = 'role, delivery_address, phone_number, address_confirmed';

type ProfileRow = {
  role?: string | null;
  delivery_address?: string | null;
  phone_number?: string | null;
  address_confirmed?: boolean | null;
};

export type User = {
  id: string;
  email: string;
  role?: string;
  deliveryAddress?: string | null;
  phoneNumber?: string | null;
  addressConfirmed?: boolean;
  [key: string]: any;
};

interface UserContextType {
  user: User | null;
  loading: boolean;
  login: (user: User) => void;
  logout: () => Promise<void>;
  setUser: (user: User | null) => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

const LOCAL_USER_KEY = 'deli.app:user';

export const UserProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = getSupabaseClient();

  useEffect(() => {
    let refreshInterval: NodeJS.Timeout | null = null;
    let profileInterval: NodeJS.Timeout | null = null;
    let cancelled = false;
    let profileChannel: ReturnType<typeof supabase.channel> | null = null;

    // Hidratación rápida desde localStorage para evitar parpadeos / deslogueos aparentes en F5
    try {
      if (typeof window !== 'undefined') {
        const raw = window.localStorage.getItem(LOCAL_USER_KEY);
        if (raw) {
          const cached = JSON.parse(raw) as User;
          setUser(cached);
        }
      }
    } catch (e) {
      console.error('No se pudo leer el usuario cacheado', e);
    }

    const unsubscribeProfileChanges = () => {
      if (profileChannel) {
        supabase.removeChannel(profileChannel);
        profileChannel = null;
      }
    };

    const clearProfileInterval = () => {
      if (profileInterval) {
        clearInterval(profileInterval);
        profileInterval = null;
      }
    };

    const refreshProfile = async (userId: string, email: string | null) => {
      try {
        const profile = await fetchProfile(userId, email);
        const mapped = mapUserWithProfile({ id: userId, email: email ?? '' } as SupabaseAuthUser, profile);
        if (!cancelled) setUser((prev) => (prev ? { ...prev, ...mapped } : mapped));
      } catch (e) {
        console.error('No se pudo refrescar el perfil bajo demanda', e);
      }
    };

    const subscribeToProfileChanges = (userId: string) => {
      unsubscribeProfileChanges();
      profileChannel = supabase
        .channel(`profile-updates-${userId}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${userId}` },
          async () => {
            try {
              const { data, error } = await supabase
                .from('profiles')
                .select(PROFILE_COLUMNS)
                .eq('id', userId)
                .maybeSingle();
              if (error) throw error;
              if (!data || cancelled) return;
              setUser((prev) =>
                prev
                  ? {
                      ...prev,
                      role: data.role ?? prev.role,
                      deliveryAddress: data.delivery_address ?? prev.deliveryAddress,
                      phoneNumber: data.phone_number ?? prev.phoneNumber,
                      addressConfirmed: data.address_confirmed ?? prev.addressConfirmed,
                    }
                  : prev,
              );
            } catch (e) {
              console.error('No se pudo refrescar el perfil tras update', e);
            }
          },
        )
        .subscribe();
    };

    const mapUserWithProfile = (authUser: SupabaseAuthUser, profile?: ProfileRow | null): User => ({
      email: authUser.email || '',
      ...authUser,
      role: profile?.role ?? 'user',
      deliveryAddress: profile?.delivery_address ?? null,
      phoneNumber: profile?.phone_number ?? null,
      addressConfirmed: profile?.address_confirmed ?? false,
    });

    const fetchProfile = async (userId: string, email: string | null): Promise<ProfileRow | null> => {
      const baseQuery = () =>
        supabase
          .from('profiles')
          .select(PROFILE_COLUMNS)
          .eq('id', userId)
          .maybeSingle();

      let { data, error } = await baseQuery();

      if (!error) return data ?? null;

      if (error.code === 'PGRST116') {
        await supabase.from('profiles').insert({ id: userId, email, role: 'user' });
        ({ data } = await baseQuery());
        return data ?? { role: 'user' };
      }

      if (error.code === '42703') {
        const { data: fallbackProfile, error: fallbackError } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', userId)
          .maybeSingle();

        if (fallbackError?.code === 'PGRST116') {
          await supabase.from('profiles').insert({ id: userId, email, role: 'user' });
          return { role: 'user' };
        }

        if (fallbackError) throw fallbackError;

        return { role: fallbackProfile?.role ?? 'user', delivery_address: null, phone_number: null, address_confirmed: false };
      }

      throw error;
    };

    const hydrateUser = async (authUser: SupabaseAuthUser | null) => {
      if (!authUser) {
        if (!cancelled) {
          setUser(null);
          unsubscribeProfileChanges();
          try {
            if (typeof window !== 'undefined') window.localStorage.removeItem(LOCAL_USER_KEY);
          } catch (e) {}
        }
        return;
      }

      try {
        const profile = await fetchProfile(authUser.id, authUser.email ?? null);
        const mapped = mapUserWithProfile(authUser, profile);
        if (!cancelled) {
          setUser(mapped);
          subscribeToProfileChanges(authUser.id);
          clearProfileInterval();
          profileInterval = setInterval(() => {
            refreshProfile(authUser.id, authUser.email ?? null);
          }, 30 * 1000);
          try {
            if (typeof window !== 'undefined') window.localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(mapped));
          } catch (e) {
            console.error('No se pudo cachear el usuario', e);
          }
        }
      } catch (profileError) {
        console.error('No se pudo cargar el perfil del usuario', profileError);
        const mapped = mapUserWithProfile(authUser);
        if (!cancelled) {
          setUser(mapped);
          try {
            if (typeof window !== 'undefined') window.localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(mapped));
          } catch (e) {}
        }
      }
    };

    const getSession = async () => {
      try {
        // Primero intentar obtener la sesión del localStorage
            clearProfileInterval();
            profileInterval = setInterval(() => {
              refreshProfile(authUser.id, authUser.email ?? null);
            }, 30 * 1000);
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          console.error('Error obteniendo la sesión de Supabase', sessionError);
          if (!cancelled) setLoading(false);
          return;
        }

        // Si hay sesión guardada, usarla
        if (sessionData?.session?.user) {
          await hydrateUser(sessionData.session.user);
        } else {
          // Si no hay sesión, intentar obtener usuario (por si acaso)
          const { data: userData } = await supabase.auth.getUser();
          await hydrateUser(userData?.user ?? null);
        }
      } catch (err) {
        console.error('Error en getSession:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    getSession();
    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      await hydrateUser(session?.user ?? null);
    });
    // Refresca la sesión cada 10 minutos
    const refreshSessionAndProfile = async () => {
      const { data } = await supabase.auth.getSession();
      await hydrateUser(data.session?.user ?? null);
    };
    refreshInterval = setInterval(() => {
      refreshSessionAndProfile();
    }, 10 * 60 * 1000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        supabase.auth.getSession().then(({ data }) => {
          const u = data.session?.user;
          if (u) refreshProfile(u.id, u.email ?? null);
        });
      }
    };
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      listener.subscription.unsubscribe();
      if (refreshInterval) clearInterval(refreshInterval);
      clearProfileInterval();
      unsubscribeProfileChanges();
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [supabase]);

  const login = (user: User) => {
    setUser(user);
    try {
      if (typeof window !== 'undefined') window.localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user));
    } catch (e) {}
  };
  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut({ scope: 'global' });
      if (error) throw error;
    } catch (error) {
      console.error('Error al cerrar sesión', error);
    } finally {
      setUser(null);
      try {
        if (typeof window !== 'undefined') window.localStorage.removeItem(LOCAL_USER_KEY);
      } catch (e) {}
    }
  };

  return (
    <UserContext.Provider value={{ user, loading, login, logout, setUser }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) throw new Error('useUser must be used within a UserProvider');
  return context;
};
