/* Capa de servicios: hoy lee mocks locales; mañana cambia a fetch sin tocar componentes. */

import type { Restaurant } from '../types/domain'
import { isSupabaseConfigured } from './supabaseClient'
import { sbGetRestaurantByIdPublic, sbGetRestaurantsPublic } from './supabaseApi'

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

const SUPABASE_TIMEOUT_MS = 8000

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | null = null
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('timeout')), ms)
  })
  try {
    return await Promise.race([promise, timeoutPromise])
  } finally {
    if (timeoutId != null) clearTimeout(timeoutId)
  }
}

export async function getRestaurants(): Promise<Restaurant[]> {
  await sleep(80)
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase no está configurado. Verificá las variables VITE_SUPABASE_* en tu entorno.')
  }
  try {
    return await withTimeout(sbGetRestaurantsPublic(), SUPABASE_TIMEOUT_MS)
  } catch (error) {
    console.error('[restaurants] supabase failed', error)
    throw new Error('No se pudieron cargar los restaurantes. Intentá de nuevo en unos segundos.')
  }
}

export async function getRestaurantById(id: string): Promise<Restaurant | null> {
  await sleep(80)
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase no está configurado. Verificá las variables VITE_SUPABASE_* en tu entorno.')
  }
  try {
    return await withTimeout(sbGetRestaurantByIdPublic(id), SUPABASE_TIMEOUT_MS)
  } catch (error) {
    console.error('[restaurants] supabase failed on detail', error)
    throw new Error('No pudimos cargar la información del restaurante. Probá de nuevo en instantes.')
  }
}

/*
  Para reemplazar por backend:
  - Cambiar getRestaurants/getRestaurantById a fetch('/api/restaurants')...
  - Mantener las mismas firmas para no tocar UI.
*/
