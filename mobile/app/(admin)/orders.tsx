/* Admin — Orders management */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '../../src/context/UserContext';
import {
  getMyRestaurants,
  getAllRestaurantsForAdmin,
  getOrdersForRestaurant,
  updateOrderStatus,
} from '../../src/services/adminApi';
import type { Restaurant } from '../../src/types/domain';

type OrderRow = {
  id: string;
  restaurant_id: string;
  customer_name: string;
  customer_address: string;
  customer_email?: string;
  payment_method?: string;
  general_note?: string;
  items: any[];
  total: number;
  status: string;
  created_at: string;
};

export default function AdminOrdersScreen() {
  const { user } = useUser();
  const isAdmin = user?.role === 'admin';

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestId, setSelectedRestId] = useState<string>('');
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRestaurants = useCallback(async () => {
    try {
      const data = isAdmin ? await getAllRestaurantsForAdmin() : await getMyRestaurants();
      setRestaurants(data);
      if (data.length > 0 && !data.find((r) => r.id === selectedRestId)) {
        setSelectedRestId(data[0].id);
      }
    } catch (e: any) {
      setError(e.message ?? 'Error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAdmin]);

  const fetchOrders = useCallback(async (restId: string) => {
    if (!restId) return;
    setLoadingOrders(true);
    try {
      const data = await getOrdersForRestaurant(restId);
      setOrders(data as OrderRow[]);
    } catch (e: any) {
      setError(e.message ?? 'Error al cargar pedidos');
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    fetchRestaurants();
  }, []);

  useEffect(() => {
    if (selectedRestId) {
      fetchOrders(selectedRestId);
    }
  }, [selectedRestId]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchRestaurants().then(() => {
      if (selectedRestId) fetchOrders(selectedRestId);
    });
  }, [selectedRestId]);

  async function handleDecision(orderId: string, status: 'aceptado' | 'rechazado') {
    setBusy(true);
    try {
      await updateOrderStatus(orderId, status);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
    } catch (e: any) {
      setError(e.message ?? 'Error');
    } finally {
      setBusy(false);
    }
  }

  const pendingOrders = useMemo(
    () => orders.filter((o) => o.status === 'pendiente'),
    [orders]
  );
  const otherOrders = useMemo(
    () => orders.filter((o) => o.status !== 'pendiente'),
    [orders]
  );

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#0f1419]">
        <ActivityIndicator size="large" color="#10b981" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-[#0f1419]">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10b981" />
        }
      >
        {/* Header */}
        <View className="px-5 pt-14 pb-4">
          <Text className="text-2xl font-bold text-white">Pedidos</Text>
          <Text className="text-sm text-white/50 mt-1">
            Gestioná los pedidos entrantes
          </Text>
        </View>

        {error && (
          <View className="mx-5 mb-4 rounded-xl bg-rose-500/10 border border-rose-500/30 p-3">
            <Text className="text-sm text-rose-400">{error}</Text>
          </View>
        )}

        {/* Restaurant selector */}
        {restaurants.length > 1 && (
          <View className="mx-5 mb-4">
            <Text className="text-xs font-semibold text-white/50 uppercase mb-2">
              Restaurante
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {restaurants.map((r) => (
                <Pressable
                  key={r.id}
                  onPress={() => setSelectedRestId(r.id)}
                  className={`mr-2 rounded-xl px-4 py-2 border ${
                    r.id === selectedRestId
                      ? 'bg-emerald-500/20 border-emerald-500/50'
                      : 'bg-white/5 border-white/10'
                  }`}
                >
                  <Text
                    className={`text-sm font-medium ${
                      r.id === selectedRestId ? 'text-emerald-400' : 'text-white/70'
                    }`}
                  >
                    {r.name || 'Sin nombre'}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        {loadingOrders ? (
          <View className="items-center py-12">
            <ActivityIndicator size="large" color="#10b981" />
          </View>
        ) : orders.length === 0 ? (
          <View className="mx-5 items-center py-12 rounded-2xl bg-white/5 border border-white/10">
            <Ionicons name="receipt-outline" size={48} color="rgba(255,255,255,0.2)" />
            <Text className="mt-3 text-base font-bold text-white">Sin pedidos</Text>
            <Text className="mt-1 text-sm text-white/40">
              No hay pedidos para este restaurante.
            </Text>
          </View>
        ) : (
          <View className="px-5">
            {/* Pending orders */}
            {pendingOrders.length > 0 && (
              <>
                <Text className="text-xs font-semibold text-amber-400 uppercase mb-2">
                  Pendientes ({pendingOrders.length})
                </Text>
                {pendingOrders.map((o) => (
                  <OrderCard
                    key={o.id}
                    order={o}
                    onAccept={() => handleDecision(o.id, 'aceptado')}
                    onReject={() => handleDecision(o.id, 'rechazado')}
                    busy={busy}
                  />
                ))}
              </>
            )}

            {/* Other orders */}
            {otherOrders.length > 0 && (
              <>
                <Text className="text-xs font-semibold text-white/40 uppercase mb-2 mt-4">
                  Historial ({otherOrders.length})
                </Text>
                {otherOrders.map((o) => (
                  <OrderCard key={o.id} order={o} busy={false} />
                ))}
              </>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function OrderCard({
  order,
  onAccept,
  onReject,
  busy,
}: {
  order: OrderRow;
  onAccept?: () => void;
  onReject?: () => void;
  busy: boolean;
}) {
  const isPending = order.status === 'pendiente';
  const isAccepted = order.status === 'aceptado';
  const isRejected = order.status === 'rechazado';

  const statusColor = isPending
    ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
    : isAccepted
    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
    : 'bg-rose-500/20 border-rose-500/40 text-rose-400';

  return (
    <View className="mb-3 rounded-xl bg-white/5 border border-white/10 p-4">
      <View className="flex-row items-start justify-between">
        <View className="flex-1">
          <Text className="text-sm font-bold text-white">
            {order.customer_name || 'Cliente'}
          </Text>
          <Text className="text-xs text-white/50 mt-0.5">
            {order.customer_address || 'Sin dirección'}
          </Text>
          {order.payment_method && (
            <Text className="text-xs text-white/40 mt-0.5">
              Pago: {order.payment_method === 'transferencia' ? 'Transferencia' : 'Efectivo'}
            </Text>
          )}
          {order.general_note ? (
            <Text className="text-xs text-white/40 mt-0.5 italic">
              Nota: {order.general_note}
            </Text>
          ) : null}
        </View>
        <View className="items-end">
          <Text className="text-base font-bold text-emerald-400">${order.total}</Text>
          <View className={`mt-1 rounded-full border px-2 py-0.5 ${statusColor}`}>
            <Text className="text-xs font-bold">{order.status}</Text>
          </View>
        </View>
      </View>

      {/* Items */}
      <View className="flex-row flex-wrap gap-1 mt-3">
        {(order.items ?? []).map((it: any, i: number) => (
          <View
            key={`${order.id}-${i}`}
            className="rounded-full bg-white/10 border border-white/10 px-3 py-1"
          >
            <Text className="text-xs text-white/70">
              {it.quantity ?? 1}x {it.name}
            </Text>
          </View>
        ))}
      </View>

      {/* Actions */}
      {isPending && onAccept && onReject && (
        <View className="flex-row gap-2 mt-3">
          <Pressable
            onPress={onAccept}
            disabled={busy}
            className="flex-1 items-center rounded-xl bg-emerald-500 py-2.5"
            style={{ opacity: busy ? 0.5 : 1 }}
          >
            <Text className="text-sm font-bold text-white">Aceptar</Text>
          </Pressable>
          <Pressable
            onPress={onReject}
            disabled={busy}
            className="flex-1 items-center rounded-xl bg-white/10 border border-white/20 py-2.5"
            style={{ opacity: busy ? 0.5 : 1 }}
          >
            <Text className="text-sm font-medium text-white/80">Rechazar</Text>
          </Pressable>
        </View>
      )}

      <Text className="text-xs text-white/20 mt-2">
        {new Date(order.created_at).toLocaleString('es-AR')}
      </Text>
    </View>
  );
}
