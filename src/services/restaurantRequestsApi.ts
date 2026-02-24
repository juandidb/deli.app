
import { getSupabaseClient } from './supabaseClient';

export async function sendRestaurantRequest({ user_id, name, address }: { user_id: string, name: string, address: string }) {
  const supabase = getSupabaseClient();
  return supabase
    .from('restaurant_requests')
    .insert([{ user_id, name, address, status: 'pendiente' }]);
}
