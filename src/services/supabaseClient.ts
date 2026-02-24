import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Usa variables de entorno; si no existen, cae a strings vacíos para evitar claves equivocadas en builds
const supabaseUrl = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) || '';
const supabaseAnonKey = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) || '';

// Diagnostic logs (printed in browser console). Mask the anon key for safety.
try {
  if (typeof window !== 'undefined') {
    console.info('[supabase] env:', {
      supabaseUrl: supabaseUrl ?? null,
      supabaseAnonKey: supabaseAnonKey ? `***${supabaseAnonKey.slice(-6)}` : null,
      configured: Boolean(supabaseUrl && supabaseAnonKey),
    });
  }
} catch (e) {
  // ignore
}

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase no está configurado. Definí VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en tu .env.');
  }
  if (!client) {
    // show a short log when client is created
    try {
      if (typeof window !== 'undefined') console.info('[supabase] creating client');
    } catch (e) {}
    client = createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true, // Habilitar persistencia de sesión
        storage: localStorage, // Usar localStorage para guardar la sesión
        autoRefreshToken: true, // Refrescar automáticamente el token de sesión
      },
    });

    // Agregar un listener para eventos de autenticación
    client.auth.onAuthStateChange((event, session) => {
      console.info('[supabase] Auth state changed:', { event, session });
    });
  }
  return client;
}
