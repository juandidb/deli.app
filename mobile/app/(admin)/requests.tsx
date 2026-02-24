/* Admin — Restaurant Requests (admin only) */

import { useCallback, useEffect, useState } from 'react';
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
  getRestaurantRequests,
  approveRestaurantRequest,
} from '../../src/services/adminApi';

type RequestRow = {
  id: string;
  user_id: string;
  name: string;
  address: string;
  status: string;
  created_at: string;
};

export default function AdminRequestsScreen() {
  const { user } = useUser();
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    try {
      setError(null);
      const { data, error: err } = await getRestaurantRequests();
      if (err) throw err;
      setRequests((data as RequestRow[]) ?? []);
    } catch (e: any) {
      setError(e.message ?? 'Error al cargar');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role !== 'admin') return;
    fetch();
  }, [user]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetch();
  }, [fetch]);

  async function handleApprove(req: RequestRow) {
    setBusy(true);
    setError(null);
    try {
      await approveRestaurantRequest(req.user_id, req.id);
      setRequests((prev) =>
        prev.map((r) => (r.id === req.id ? { ...r, status: 'aprobado' } : r))
      );
    } catch (e: any) {
      setError(e.message ?? 'No se pudo aprobar');
    } finally {
      setBusy(false);
    }
  }

  if (user?.role !== 'admin') {
    return (
      <View className="flex-1 items-center justify-center bg-[#0f1419]">
        <Ionicons name="lock-closed-outline" size={48} color="rgba(255,255,255,0.2)" />
        <Text className="mt-3 text-white/60">Solo para administradores</Text>
      </View>
    );
  }

  const pending = requests.filter((r) => r.status === 'pendiente');
  const approved = requests.filter((r) => r.status === 'aprobado');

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
          <Text className="text-2xl font-bold text-white">Solicitudes</Text>
          <Text className="text-sm text-white/50 mt-1">
            Aprobá solicitudes de nuevos restaurantes
          </Text>
        </View>

        {error && (
          <View className="mx-5 mb-4 rounded-xl bg-rose-500/10 border border-rose-500/30 p-3">
            <Text className="text-sm text-rose-400">{error}</Text>
          </View>
        )}

        {loading ? (
          <View className="items-center py-12">
            <ActivityIndicator size="large" color="#10b981" />
          </View>
        ) : requests.length === 0 ? (
          <View className="mx-5 items-center py-12 rounded-2xl bg-white/5 border border-white/10">
            <Ionicons name="mail-outline" size={48} color="rgba(255,255,255,0.2)" />
            <Text className="mt-3 text-base font-bold text-white">Sin solicitudes</Text>
            <Text className="mt-1 text-sm text-white/40">No hay solicitudes pendientes.</Text>
          </View>
        ) : (
          <View className="px-5">
            {/* Pending section */}
            {pending.length > 0 && (
              <>
                <Text className="text-xs font-semibold text-amber-400 uppercase mb-2">
                  Pendientes ({pending.length})
                </Text>
                {pending.map((req) => (
                  <RequestCard
                    key={req.id}
                    request={req}
                    onApprove={() => handleApprove(req)}
                    busy={busy}
                  />
                ))}
              </>
            )}

            {/* Approved section */}
            {approved.length > 0 && (
              <>
                <Text className="text-xs font-semibold text-emerald-400 uppercase mb-2 mt-4">
                  Aprobadas ({approved.length})
                </Text>
                {approved.map((req) => (
                  <RequestCard key={req.id} request={req} busy={false} />
                ))}
              </>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function RequestCard({
  request,
  onApprove,
  busy,
}: {
  request: RequestRow;
  onApprove?: () => void;
  busy: boolean;
}) {
  const isPending = request.status === 'pendiente';
  const isApproved = request.status === 'aprobado';

  return (
    <View className="mb-3 rounded-xl bg-white/5 border border-white/10 p-4">
      <View className="flex-row items-start justify-between">
        <View className="flex-1">
          <Text className="text-sm font-bold text-white">{request.name}</Text>
          <Text className="text-xs text-white/50 mt-0.5">{request.address}</Text>
          <Text className="text-xs text-white/30 mt-1">
            Solicitante: {request.user_id.slice(0, 8)}…
          </Text>
          <Text className="text-xs text-white/30">
            {new Date(request.created_at).toLocaleDateString('es-AR')}
          </Text>
        </View>

        <View className="items-end">
          {isApproved && (
            <View className="rounded-full bg-emerald-500/20 border border-emerald-500/40 px-3 py-1">
              <Text className="text-xs font-bold text-emerald-400">Aprobado</Text>
            </View>
          )}
          {isPending && onApprove && (
            <Pressable
              onPress={onApprove}
              disabled={busy}
              className="rounded-xl bg-emerald-500 px-4 py-2"
              style={{ opacity: busy ? 0.5 : 1 }}
            >
              <Text className="text-sm font-bold text-white">Aprobar</Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}
