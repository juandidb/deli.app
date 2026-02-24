import type { MenuItem, Restaurant } from '../types/domain';
import { getSupabaseClient } from './supabaseClient';

type RestaurantRow = {
  id: string;
  owner_user_id: string;
  name: string;
  phone: string;
  address: string;
  hours: string;
  categories: string[];
  image: string;
  deliveryCost?: number;
  estimatedTime?: string;
  onlyTakeaway?: boolean;
};

type MenuItemRow = {
  id: string;
  restaurant_id: string;
  name: string;
  price: number;
  description: string;
  available: boolean;
  category: string;
  image: string | null;
  extras: { id: string; name: string; price: number }[] | null;
};

/* ---------- Auth ---------- */

export async function sbGetSession() {
  const sb = getSupabaseClient();
  return sb.auth.getSession();
}

export async function sbSignIn(email: string, password: string) {
  const sb = getSupabaseClient();
  return sb.auth.signInWithPassword({ email, password });
}

export async function sbSignUp(email: string, password: string) {
  const sb = getSupabaseClient();
  return sb.auth.signUp({ email, password });
}

export async function sbSignOut() {
  const sb = getSupabaseClient();
  return sb.auth.signOut();
}

/* ---------- Helpers ---------- */

function toDomainRestaurant(r: RestaurantRow, menu: MenuItemRow[]): Restaurant {
  return {
    id: r.id,
    name: r.name,
    categories: r.categories ?? [],
    phone: r.phone,
    address: r.address,
    hours: r.hours,
    image: r.image,
    deliveryCost: r.deliveryCost,
    estimatedTime: r.estimatedTime,
    onlyTakeaway: r.onlyTakeaway ?? false,
    menu: menu.map((m) => ({
      id: m.id,
      name: m.name,
      price: m.price,
      description: m.description,
      available: m.available,
      category: m.category,
      image: m.image ?? undefined,
      extras: Array.isArray(m.extras) ? m.extras : [],
    })),
  };
}

/* ---------- Restaurants ---------- */

export async function sbGetRestaurantsPublic(): Promise<Restaurant[]> {
  const sb = getSupabaseClient();

  const { data: rs, error: rErr } = await sb
    .from('restaurants')
    .select(
      'id, owner_user_id, name, phone, address, hours, categories, image, deliveryCost, estimatedTime, onlyTakeaway'
    )
    .order('name');

  if (rErr) throw rErr;
  if (!rs || rs.length === 0) return [];

  const ids = rs.map((r: any) => r.id);
  const { data: menu, error: mErr } = await sb
    .from('menu_items')
    .select('id, restaurant_id, name, price, description, available, category, image, extras')
    .in('restaurant_id', ids)
    .order('name');
  if (mErr) throw mErr;

  const byRestaurantId = new Map<string, MenuItemRow[]>();
  (menu ?? []).forEach((m: any) => {
    const arr = byRestaurantId.get(m.restaurant_id) ?? [];
    arr.push(m);
    byRestaurantId.set(m.restaurant_id, arr);
  });

  return (rs as RestaurantRow[]).map((r) =>
    toDomainRestaurant(r, byRestaurantId.get(r.id) ?? [])
  );
}

export async function sbGetRestaurantByIdPublic(
  id: string
): Promise<Restaurant | null> {
  const sb = getSupabaseClient();

  const { data: r, error: rErr } = await sb
    .from('restaurants')
    .select(
      'id, owner_user_id, name, phone, address, hours, categories, image, deliveryCost, estimatedTime, onlyTakeaway'
    )
    .eq('id', id)
    .maybeSingle();

  if (rErr) throw rErr;
  if (!r) return null;

  const { data: menu, error: mErr } = await sb
    .from('menu_items')
    .select('id, restaurant_id, name, price, description, available, category, image, extras')
    .eq('restaurant_id', id)
    .order('name');
  if (mErr) throw mErr;

  return toDomainRestaurant(r as RestaurantRow, (menu ?? []) as MenuItemRow[]);
}
