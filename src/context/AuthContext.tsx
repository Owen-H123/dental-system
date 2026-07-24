// context/AuthContext.tsx
// Usa auth.users de Supabase directamente — NO tabla "users" personalizada

import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User as SupabaseUser } from '@supabase/supabase-js';
import { supabase, onAuthStateChange } from '@/lib/supabase';

// ── Usuario de prueba (activo solo cuando Supabase no está configurado) ──────
const DEV_EMAIL = 'admin@dental.test'
const DEV_PASSWORD = 'admin1234'
const DEV_USER: User = {
  id: 'dev-admin-001',
  email: DEV_EMAIL,
  full_name: 'Administrador',
  clinic_name: 'Clínica Demo',
}
const IS_DEV_MODE = !import.meta.env.VITE_SUPABASE_URL
const DEV_SESSION_KEY = 'dental_dev_session'

interface User {
  id: string;
  email: string;
  full_name: string;
  clinic_name: string;
}

interface AuthContextType {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (data: { full_name?: string; clinic_name?: string }) => Promise<void>;
  error: string | null;
}

/**
 * Traduce errores de Supabase Auth a mensajes claros en español.
 * No se expone el detalle técnico al usuario final.
 */
function translateAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const map: Array<[RegExp, string]> = [
    [/invalid login credentials|credenciales incorrectas/i, 'Correo o contraseña incorrectos.'],
    [/email not confirmed/i, 'Tu cuenta aún no está confirmada. Contacta al administrador.'],
    [/user is banned|user.*disabled/i, 'Tu cuenta está deshabilitada. Contacta al administrador.'],
    [/rate limit|too many requests/i, 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.'],
    [/network|fetch/i, 'Sin conexión con el servidor. Revisa tu internet.'],
  ];
  for (const [pattern, message] of map) {
    if (pattern.test(raw)) return message;
  }
  return 'No se pudo iniciar sesión. Inténtalo de nuevo.';
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Extrae datos de usuario desde auth.users (user_metadata)
 */
function extractUser(supabaseUser: SupabaseUser): User {
  const meta = supabaseUser.user_metadata || {};
  return {
    id: supabaseUser.id,
    email: supabaseUser.email || '',
    full_name: meta.full_name || '',
    clinic_name: meta.clinic_name || '',
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (IS_DEV_MODE) {
      // Restaurar sesión dev desde localStorage
      const saved = localStorage.getItem(DEV_SESSION_KEY)
      if (saved) {
        setUser(DEV_USER)
        setSession({ user: {} } as unknown as Session)
      }
      setLoading(false)
      return
    }

    setLoading(true);
    const getSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        setSession(session);
        if (session?.user) setUser(extractUser(session.user));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al cargar sesión');
      } finally {
        setLoading(false);
      }
    };
    getSession();

    const { data: { subscription } } = onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      if (newSession?.user) setUser(extractUser(newSession.user));
      else setUser(null);
    });

    return () => { subscription?.unsubscribe(); };
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      setError(null);

      if (IS_DEV_MODE) {
        if (email === DEV_EMAIL && password === DEV_PASSWORD) {
          localStorage.setItem(DEV_SESSION_KEY, '1')
          setUser(DEV_USER)
          setSession({ user: {} } as unknown as Session)
          return
        }
        throw new Error('Credenciales incorrectas')
      }

      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    } catch (err) {
      setError(translateAuthError(err));
      throw err;
    }
  };

  // Nota SaaS: el registro público está deshabilitado a propósito.
  // Los usuarios se crean solo desde el Dashboard de Supabase
  // (Authentication → Users → Add user) — ver DATABASE.md.

  const updateProfile = async (data: { full_name?: string; clinic_name?: string }) => {
    if (IS_DEV_MODE) {
      setUser(prev => prev ? { ...prev, ...data } : prev)
      return
    }
    const { data: updated, error } = await supabase.auth.updateUser({ data })
    if (error) throw error
    if (updated.user) setUser(extractUser(updated.user))
  }

  const signOut = async () => {
    try {
      setError(null);
      if (IS_DEV_MODE) {
        localStorage.removeItem(DEV_SESSION_KEY)
        setUser(null)
        setSession(null)
        return
      }
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setUser(null);
      setSession(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al cerrar sesión';
      setError(message);
      throw err;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        loading,
        signIn,
        signOut,
        updateProfile,
        error,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
}