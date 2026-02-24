import { getSupabaseClient } from './supabaseClient';

export async function setAdminRole(email: string) {
  const supabase = getSupabaseClient();
  // Busca el usuario por email
  const { data, error } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', email)
    .single();
  if (error || !data?.id) throw new Error('Usuario no encontrado');
  // Actualiza el rol a admin
  const { error: updateError } = await supabase
    .from('profiles')
    .update({ role: 'admin' })
    .eq('id', data.id);
  if (updateError) throw new Error('No se pudo actualizar el rol');
  return true;
}
