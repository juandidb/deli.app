import { useState } from 'react';
import { useUser } from '../context/UserContext';
import { sendRestaurantRequest } from '../services/restaurantRequestsApi';

export default function RegisterRestaurantPage() {
  const { user } = useUser();
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    await sendRestaurantRequest({ user_id: user.id, name, address });
    setLoading(false);
    setSuccess(true);
  };

  if (!user) return <div className="p-8">Debes iniciar sesión para solicitar el registro de tu restaurante.</div>;

  return (
    <div className="max-w-md mx-auto p-8">
      <h2 className="text-2xl font-bold mb-4">Solicitar registro de restaurante</h2>
      {success ? (
        <div className="text-green-600 font-semibold">¡Solicitud enviada! Te contactaremos pronto.</div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block mb-1 font-semibold">Nombre del restaurante</label>
            <input className="input w-full" value={name} onChange={e => setName(e.target.value)} required />
          </div>
          <div>
            <label className="block mb-1 font-semibold">Dirección</label>
            <input className="input w-full" value={address} onChange={e => setAddress(e.target.value)} required />
          </div>
          <button className="btn btn-primary w-full" type="submit" disabled={loading}>Enviar solicitud</button>
        </form>
      )}
      <div className="mt-6 text-sm text-slate-500">Solo el administrador puede aprobar tu solicitud y habilitar el acceso al panel.</div>
    </div>
  );
}
