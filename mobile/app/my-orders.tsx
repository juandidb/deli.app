/* Mis Pedidos — Order history for the current user */

import { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '../src/context/UserContext';
import { getSupabaseClient } from '../src/services/supabaseClient';

type OrderRow = {
  id: string;
  restaurant_id: string;
  restaurant_name?: string;
  customer_name: string;
  customer_address: string;
  payment_method?: string;
  general_note?: string;
  items: any[];
  total: number;
  status: string;
  created_at: string;
};

async function getMyOrders(): Promise<OrderRow[]> {
  const sb = getSupabaseClient();
  const { data: session } = await sb.auth.getSession();
  const email = session.session?.user.email;
  if (!email) return [];

  const { data, error } = await sb
    .from('orders')
    .select('*')
    .eq('customer_email', email)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as OrderRow[];
}

export default function MyOrdersScreen() {
  const { user } = useUser();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    try {
      setError(null);
      const data = await getMyOrders();
      setOrders(data);
    } catch (e: any) {
      setError(e.message ?? 'Error al cargar pedidos');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (user) fetchOrders();
    else setLoading(false);
  }, [user]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchOrders();
  }, [fetchOrders]);

  const statusStyle = (status: string) => {
    switch (status) {
      case 'aceptado':
        return { bg: 'bg-emerald-500/20', border: 'border-emerald-500/40', text: 'text-emerald-500' };
      case 'rechazado':
        return { bg: 'bg-rose-500/20', border: 'border-rose-500/40', text: 'text-rose-500' };
      default:
        return { bg: 'bg-amber-500/20', border: 'border-amber-500/40', text: 'text-amber-500' };
    }
  };

  return (
    <View className="flex-1 bg-[#e95322]">
      {/* Header */}
      <View className="flex-row items-center gap-3 px-5 pt-14 pb-4">
        <Pressable onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="white" />
        </Pressable>
        <Text className="text-xl font-bold text-white">Mis Pedidos</Text>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="white" />
        </View>
      ) : error ? (
        <View className="mx-5 rounded-xl bg-white/10 p-4">
          <Text className="text-sm text-white/80">{error}</Text>
        </View>
      ) : orders.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6">
          <Ionicons name="receipt-outline" size={56} color="rgba(255,255,255,0.3)" />
          <Text className="mt-4 text-lg font-bold text-white">Sin pedidos</Text>
          <Text className="mt-1 text-sm text-white/60 text-center">
            Todavía no hiciste ningún pedido. ¡Explorá los restaurantes!
          </Text>
          <Pressable
            onPress={() => router.push('/(tabs)')}
            className="mt-6 rounded-full bg-[#f5cb58] px-8 py-3"
          >
            <Text className="font-bold text-[#391713]">Ver restaurantes</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          className="flex-1 px-5"
          contentContainerStyle={{ paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="white" />}
        >
          {orders.map((o) => {
            const s = statusStyle(o.status);
            return (
              <View
                key={o.id}
                className="mb-3 rounded-2xl bg-white p-4"
                style={{ elevation: 2, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } }}
              >
                <View className="flex-row items-start justify-between">
                  <View className="flex-1">
                    <Text className="text-base font-bold text-[#391713]">
                      {o.restaurant_name || 'Restaurante'}
                    </Text>
                    <Text className="text-xs text-[#391713]/50 mt-0.5">
                      {new Date(o.created_at).toLocaleDateString('es-AR', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-lg font-bold text-[#e95322]">${o.total}</Text>
                    <View className={`mt-1 rounded-full border px-2.5 py-0.5 ${s.bg} ${s.border}`}>
                      <Text className={`text-xs font-bold capitalize ${s.text}`}>{o.status}</Text>
                    </View>
                  </View>
                </View>

                {/* Items */}
                <View className="flex-row flex-wrap gap-1 mt-3">
                  {(o.items ?? []).map((it: any, i: number) => (
                    <View key={i} className="rounded-full bg-[#f3e9b5] px-3 py-1">
                      <Text className="text-xs text-[#391713]/70">
                        {it.quantity ?? 1}x {it.name}
                      </Text>
                    </View>
                  ))}
                </View>

                {o.payment_method && (
                  <Text className="text-xs text-[#391713]/40 mt-2">
                    Pago: {o.payment_method === 'transferencia' ? 'Transferencia' : 'Efectivo'}
                  </Text>
                )}
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}
