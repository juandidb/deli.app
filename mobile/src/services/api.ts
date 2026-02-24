import type { Restaurant } from '../types/domain';
import { isSupabaseConfigured } from './supabaseClient';
import { sbGetRestaurantByIdPublic, sbGetRestaurantsPublic } from './supabaseApi';

const TIMEOUT_MS = 8000;

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('timeout')), ms);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timeoutId != null) clearTimeout(timeoutId);
  }
}

export async function getRestaurants(): Promise<Restaurant[]> {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase no está configurado.');
  }
  return withTimeout(sbGetRestaurantsPublic(), TIMEOUT_MS);
}

export async function getRestaurantById(
  id: string
): Promise<Restaurant | null> {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase no está configurado.');
  }
  return withTimeout(sbGetRestaurantByIdPublic(id), TIMEOUT_MS);
}
