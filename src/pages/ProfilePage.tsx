import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { useUser } from '../context/UserContext';
import { useNotification } from '../context/NotificationContext';
import { useOrders } from '../context/OrdersContext';
import { canAccessRestaurantPanel } from '../utils/roles';
import type { Role } from '../utils/roles';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { sbGetMyRestaurants } from '../services/supabaseApi';
import { formatNumber } from '../utils/formatNumber';
import type { Order } from '../types/domain';

export default function ProfilePage() {
  const { user, loading } = useUser();
  const { orders } = useOrders();
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [myRestaurantIds, setMyRestaurantIds] = useState<string[]>([]);
  const { addNotification } = useNotification();
  const role = (user?.role ?? undefined) as Role | undefined;
  const isRestaurant = role === 'restaurant';
  const canManageRestaurant = canAccessRestaurantPanel(role);
  const approvalNoticeShown = useRef(false);
  const supabaseEnabled = isSupabaseConfigured();

  useEffect(() => {
    if (!user || !isRestaurant) {
      setMyRestaurantIds([]);
      setOrdersLoading(false);
      return;
    }

    if (!supabaseEnabled) {
      setOrdersLoading(false);
      return;
    }

    let active = true;
    setOrdersLoading(true);
    sbGetMyRestaurants()
      .then((mine) => {
        if (!active) return;
        setMyRestaurantIds(mine.map((r) => r.id));
      })
      .catch((e) => {
        console.error('No se pudieron cargar los restaurantes del usuario', e);
        if (!active) return;
        addNotification('No pudimos cargar tus restaurantes. Intentá de nuevo.', 'error');
      })
      .finally(() => {
        if (!active) return;
        setOrdersLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, isRestaurant, supabaseEnabled, addNotification]);

  useEffect(() => {
    if (user?.role !== 'restaurant') return;
    if (approvalNoticeShown.current) return;
    approvalNoticeShown.current = true;
    try {
      if (typeof window !== 'undefined') {
        const key = 'deli.app:restaurant-approval-notice';
        const already = window.sessionStorage.getItem(key);
        if (already) return;
        window.sessionStorage.setItem(key, '1');
      }
    } catch {}
    addNotification('¡Tu solicitud fue aprobada! Ya puedes acceder al panel de restaurante.', 'success');
  }, [user?.role, addNotification]);

  const visibleOrders = useMemo(() => {
    if (!user) return [] as Order[];
    if (isRestaurant) {
      if (myRestaurantIds.length === 0) return orders;
      return orders.filter((o) => myRestaurantIds.includes(o.restaurantId));
    }
    const email = user.email?.toLowerCase?.() ?? '';
    return orders.filter((o) => (o.customerEmail ?? '').toLowerCase() === email);
  }, [orders, isRestaurant, myRestaurantIds, user]);

  const formatDate = (value: string) => {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return parsed.toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const statusTone = (status: Order['status']) => {
    if (status === 'aceptado') return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';
    if (status === 'rechazado') return 'border-rose-500/40 bg-rose-500/15 text-rose-300';
    return 'border-amber-400/40 bg-amber-400/15 text-amber-200';
  };

  if (loading) return <div className="flex min-h-[40vh] items-center justify-center"><span className="block h-12 w-12 animate-spin rounded-full border-[3px] border-white/10 border-t-emerald-400" /></div>;
  if (!user) return <div className="rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-white backdrop-blur-sm">No has iniciado sesión.</div>;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-[2rem] border border-white/10 bg-gradient-to-b from-white/5 to-transparent p-8 backdrop-blur-sm">
        <h2 className="text-2xl font-bold text-white">Mi perfil</h2>
        <div className="mt-6 space-y-3">
          <div className="flex items-center gap-3">
            <span className="text-sm text-white/50">Email:</span>
            <span className="font-medium text-white">{user.email}</span>
          </div>
          {user.role && (
            <div className="flex items-center gap-3">
              <span className="text-sm text-white/50">Rol:</span>
              <span className="inline-flex rounded-full border border-emerald-500/50 bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-400">{user.role}</span>
            </div>
          )}
        </div>
      </div>

      {canManageRestaurant && (
        <div className="rounded-[2rem] border border-emerald-500/50 bg-gradient-to-br from-emerald-500/10 to-teal-500/5 p-8 backdrop-blur-sm">
          <div className="text-lg font-semibold text-white">Gestioná tu restaurante</div>
          <p className="mt-2 text-sm text-white/60">
            Accedé al panel para editar tu carta, horarios y platos publicados. Solo verás tus propios restaurantes.
          </p>
          <Link
            to="/admin"
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_40px_rgba(16,185,129,0.3)] transition hover:shadow-[0_14px_50px_rgba(16,185,129,0.4)]"
          >
            Abrir panel
          </Link>
        </div>
      )}

      <div className="rounded-[2rem] border border-white/10 bg-gradient-to-b from-white/5 to-transparent p-8 backdrop-blur-sm">
        <h3 className="text-lg font-semibold text-white">Historial de pedidos</h3>
        {ordersLoading ? (
          <div className="mt-4 flex items-center gap-2 text-white/50">
            <span className="block h-5 w-5 animate-spin rounded-full border-2 border-white/10 border-t-emerald-400" />
            Cargando pedidos...
          </div>
        ) : visibleOrders.length === 0 ? (
          <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-4 text-center text-sm text-white/50">
            {isRestaurant ? 'Todavía no recibiste pedidos para tus restaurantes.' : 'No hay pedidos registrados.'}
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-white/10">
            {visibleOrders.map(order => (
              <li key={order.id} className="flex flex-col gap-2 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm text-white/60">#{order.id.slice(0, 8)} · {formatDate(order.createdAt)}</span>
                  <span className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${statusTone(order.status)}`}>
                    {order.status}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm text-white/70">
                    {isRestaurant ? (
                      <span className="font-semibold text-white">{order.customerName || 'Cliente sin nombre'}</span>
                    ) : (
                      <span className="font-semibold text-white">{order.restaurantName}</span>
                    )}
                  </div>
                  <span className="text-lg font-bold text-emerald-400">${formatNumber(order.total)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-white/50">Próximamente podrás editar tus datos y ver más detalles de tus pedidos.</div>
      </div>
    </div>
  );
}
