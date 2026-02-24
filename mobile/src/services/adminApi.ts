import { getSupabaseClient } from './supabaseClient';
import type { MenuItem, Restaurant } from '../types/domain';

/* ---------- Types ---------- */

type RestaurantRow = {
  id: string;
  owner_user_id: string;
  name: string;
  phone: string;
  address: string;
  hours: string;
  categories: string[];
  image: string;
  deliveryCost?: number | null;
  estimatedTime?: string | null;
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
    deliveryCost: r.deliveryCost ?? undefined,
    estimatedTime: r.estimatedTime ?? undefined,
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

/* ---------- Restaurants (owner) ---------- */

export async function getMyRestaurants(): Promise<Restaurant[]> {
  const sb = getSupabaseClient();
  const { data: sessionData } = await sb.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) return [];

  const { data: rs, error: rErr } = await sb
    .from('restaurants')
    .select('id, owner_user_id, name, phone, address, hours, categories, image, deliveryCost, estimatedTime, onlyTakeaway')
    .eq('owner_user_id', userId)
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

  const byId = new Map<string, MenuItemRow[]>();
  (menu ?? []).forEach((m: any) => {
    const arr = byId.get(m.restaurant_id) ?? [];
    arr.push(m);
    byId.set(m.restaurant_id, arr);
  });

  return (rs as RestaurantRow[]).map((r) => toDomainRestaurant(r, byId.get(r.id) ?? []));
}

export async function getAllRestaurantsForAdmin(): Promise<Restaurant[]> {
  const sb = getSupabaseClient();

  const { data: rs, error: rErr } = await sb
    .from('restaurants')
    .select('id, owner_user_id, name, phone, address, hours, categories, image, deliveryCost, estimatedTime, onlyTakeaway')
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

  const byId = new Map<string, MenuItemRow[]>();
  (menu ?? []).forEach((m: any) => {
    const arr = byId.get(m.restaurant_id) ?? [];
    arr.push(m);
    byId.set(m.restaurant_id, arr);
  });

  return (rs as RestaurantRow[]).map((r) => toDomainRestaurant(r, byId.get(r.id) ?? []));
}

/* ---------- Upsert / Delete restaurant ---------- */

export async function upsertRestaurant(r: Restaurant): Promise<void> {
  const sb = getSupabaseClient();
  const { data: sessionData } = await sb.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) throw new Error('No autenticado');

  const { data: updated, error: uErr } = await sb
    .from('restaurants')
    .update({
      name: r.name,
      phone: r.phone,
      address: r.address,
      hours: r.hours,
      categories: r.categories,
      image: r.image,
      deliveryCost: r.deliveryCost ?? null,
      estimatedTime: r.estimatedTime ?? null,
      onlyTakeaway: r.onlyTakeaway ?? false,
    })
    .eq('id', r.id)
    .select('id');
  if (uErr) throw uErr;
  if (updated && updated.length > 0) return;

  const row: RestaurantRow = {
    id: r.id,
    owner_user_id: userId,
    name: r.name,
    phone: r.phone,
    address: r.address,
    hours: r.hours,
    categories: r.categories,
    image: r.image,
    deliveryCost: r.deliveryCost ?? null,
    estimatedTime: r.estimatedTime ?? null,
    onlyTakeaway: r.onlyTakeaway ?? false,
  };
  const { error: iErr } = await sb.from('restaurants').insert(row);
  if (iErr) throw iErr;
}

export async function deleteRestaurant(restaurantId: string): Promise<void> {
  const sb = getSupabaseClient();
  const { error: mErr } = await sb.from('menu_items').delete().eq('restaurant_id', restaurantId);
  if (mErr) throw mErr;
  const { error: rErr } = await sb.from('restaurants').delete().eq('id', restaurantId);
  if (rErr) throw rErr;
}

/* ---------- Menu items ---------- */

export async function upsertMenuItem(restaurantId: string, item: MenuItem): Promise<void> {
  const sb = getSupabaseClient();
  const row: MenuItemRow = {
    id: item.id,
    restaurant_id: restaurantId,
    name: item.name,
    price: item.price,
    description: item.description,
    available: item.available,
    category: item.category,
    image: item.image ?? null,
    extras: item.extras ?? [],
  };
  const { error } = await sb.from('menu_items').upsert(row);
  if (error) throw error;
}

export async function deleteMenuItem(itemId: string): Promise<void> {
  const sb = getSupabaseClient();
  const { error } = await sb.from('menu_items').delete().eq('id', itemId);
  if (error) throw error;
}

/* ---------- Image uploads (using fetch for RN) ---------- */

export async function uploadCoverImage(restaurantId: string, uri: string): Promise<string> {
  const sb = getSupabaseClient();
  const ext = uri.split('.').pop()?.split('?')[0] || 'jpg';
  const path = `restaurants/${restaurantId}/cover.${ext}`;

  const response = await fetch(uri);
  const blob = await response.blob();

  const { error } = await sb.storage.from('menu-images').upload(path, blob, {
    upsert: true,
    cacheControl: '3600',
    contentType: `image/${ext}`,
  });
  if (error) throw error;
  const { data } = sb.storage.from('menu-images').getPublicUrl(path);
  return data.publicUrl;
}

export async function uploadMenuItemImage(
  restaurantId: string,
  itemId: string,
  uri: string
): Promise<string> {
  const sb = getSupabaseClient();
  const ext = uri.split('.').pop()?.split('?')[0] || 'jpg';
  const path = `restaurants/${restaurantId}/menu/${itemId}.${ext}`;

  const response = await fetch(uri);
  const blob = await response.blob();

  const { error } = await sb.storage.from('menu-images').upload(path, blob, {
    upsert: true,
    cacheControl: '3600',
    contentType: `image/${ext}`,
  });
  if (error) throw error;
  const { data } = sb.storage.from('menu-images').getPublicUrl(path);
  return data.publicUrl;
}

/* ---------- Restaurant requests (admin) ---------- */

export async function getRestaurantRequests() {
  const sb = getSupabaseClient();
  return sb
    .from('restaurant_requests')
    .select('*')
    .order('created_at', { ascending: false });
}

export async function approveRestaurantRequest(userId: string, requestId: string) {
  const sb = getSupabaseClient();
  // Set user role to restaurant
  const { error: roleErr } = await sb
    .from('profiles')
    .update({ role: 'restaurant' })
    .eq('id', userId);
  if (roleErr) throw roleErr;

  // Approve request
  const { error } = await sb
    .from('restaurant_requests')
    .update({ status: 'aprobado' })
    .eq('id', requestId);
  if (error) throw error;
}

/* ---------- Orders ---------- */

export async function getOrdersForRestaurant(restaurantId: string) {
  const sb = getSupabaseClient();
  const { data, error } = await sb
    .from('orders')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function updateOrderStatus(orderId: string, status: 'aceptado' | 'rechazado') {
  const sb = getSupabaseClient();
  const { error } = await sb
    .from('orders')
    .update({ status })
    .eq('id', orderId);
  if (error) throw error;
}
