import { useEffect, useRef, useState } from 'react';
import { useUser } from '../context/UserContext';
import { getRequests, approveRequest } from '../services/adminRequestsApi';
import { useNotification } from '../context/NotificationContext';

export default function AdminRequestsPage() {
  const { user } = useUser();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const prevPendingCount = useRef(0);
  const { addNotification } = useNotification();

  useEffect(() => {
    if (!user || user.role !== 'admin') return;
    setLoading(true);
    getRequests().then(res => {
      setRequests(res.data || []);
      const pending = (res.data || []).filter((r: any) => r.status === 'pendiente').length;
      if (pending > prevPendingCount.current) {
        addNotification('Tienes nuevas solicitudes de restaurantes pendientes', 'info');
      }
      prevPendingCount.current = pending;
      setLoading(false);
    }).catch(() => {
      setError('Error al cargar solicitudes');
      setLoading(false);
    });
  }, [user, addNotification]);

  const handleApprove = async (req: any) => {
    setLoading(true);
    setError('');
    try {
      await approveRequest(req.user_id, req.id);
      setRequests(prev => prev.map(r => (r.id === req.id ? { ...r, status: 'aprobado' } : r)));
      prevPendingCount.current = Math.max(0, prevPendingCount.current - 1);
    } catch (err) {
      console.error('No se pudo aprobar la solicitud', err);
      setError('No se pudo aprobar la solicitud. Intentalo nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  if (!user || user.role !== 'admin') return <div className="p-8">Acceso solo para administradores.</div>;

  return (
    <div className="max-w-2xl mx-auto p-8">
      <h2 className="text-2xl font-bold mb-4">Solicitudes de restaurantes</h2>
      {loading ? <div>Cargando...</div> : null}
      {error && <div className="text-red-600">{error}</div>}
      <ul className="divide-y divide-slate-200">
        {requests.map(req => (
          <li key={req.id} className="py-3 flex justify-between items-center">
            <div>
              <div className="font-semibold">{req.name}</div>
              <div className="text-xs text-slate-500">{req.address}</div>
              <div className="text-xs text-slate-400">Solicitante: {req.user_id}</div>
              <div className="text-xs text-slate-400">Estado: {req.status}</div>
            </div>
            {req.status === 'pendiente' && (
              <button className="btn btn-primary" onClick={() => handleApprove(req)} disabled={loading}>Aprobar</button>
            )}
            {req.status === 'aprobado' && (
              <span className="text-green-600 font-semibold">Aprobado</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
