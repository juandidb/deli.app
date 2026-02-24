/**
 * Script para asignar rol admin a usuarios específicos.
 * Ejecutar con: npx tsx scripts/set-admin.ts
 */
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

const ADMIN_EMAILS = [
  'juandidb@gmail.com',
  'juandibenedetto99@gmail.com',
];

async function main() {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    console.error('❌ Definí EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY en .env');
    process.exit(1);
  }

  const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

  for (const email of ADMIN_EMAILS) {
    console.log(`\n🔍 Buscando perfil de ${email}…`);

    // Intentar buscar por email en profiles
    const { data: byEmail, error: emailErr } = await sb
      .from('profiles')
      .select('id, email, role')
      .eq('email', email)
      .maybeSingle();

    if (byEmail) {
      console.log(`  Encontrado: id=${byEmail.id}, rol actual="${byEmail.role}"`);
      if (byEmail.role === 'admin') {
        console.log(`  ✅ Ya es admin.`);
        continue;
      }
      const { error } = await sb
        .from('profiles')
        .update({ role: 'admin' })
        .eq('id', byEmail.id);
      if (error) {
        console.error(`  ❌ Error al actualizar: ${error.message}`);
      } else {
        console.log(`  ✅ Rol actualizado a admin.`);
      }
    } else {
      console.log(`  ⚠️  No se encontró perfil con email="${email}".`);
      if (emailErr) console.log(`  Error: ${emailErr.message}`);
      console.log(`  Tip: Aseguráte de que el usuario se haya logueado al menos una vez.`);
      console.log(`  Si la tabla profiles no tiene columna "email", intentá buscar por auth.users.`);
    }
  }

  console.log('\n✨ Listo.\n');
}

main().catch(console.error);
