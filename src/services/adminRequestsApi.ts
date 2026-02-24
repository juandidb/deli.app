import { getSupabaseClient } from './supabaseClient';
import { setRestaurantRole } from './profilesApi';

export async function getRequests() {
  const supabase = getSupabaseClient();
  return supabase
    .from('restaurant_requests')
    .select('*')
    .order('created_at', { ascending: false });
}

export async function approveRequest(userId: string, requestId: string) {
  const supabase = getSupabaseClient();
  await setRestaurantRole(userId);

  const { error } = await supabase
    .from('restaurant_requests')
    .update({ status: 'aprobado' })
    .eq('id', requestId);

  if (error) throw error;
}
