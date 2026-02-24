import { getSupabaseClient } from './supabaseClient';

export async function setRestaurantRole(userId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('profiles')
    .update({ role: 'restaurant' })
    .eq('id', userId)
    .select('id')
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error('No se encontró el perfil del usuario');
}

export async function updateUserContactInfo(params: { userId: string; address: string; phoneNumber: string }) {
  const supabase = getSupabaseClient();
  return supabase
    .from('profiles')
    .update({
      delivery_address: params.address,
      phone_number: params.phoneNumber,
      address_confirmed: true,
    })
    .eq('id', params.userId);
}
