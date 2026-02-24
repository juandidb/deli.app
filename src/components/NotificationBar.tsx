import { useNotification } from '../context/NotificationContext';

export default function NotificationBar() {
  const { notifications, removeNotification } = useNotification();

  if (notifications.length === 0) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-3">
      {notifications.map(n => (
        <div
          key={n.id}
          className={
            `px-5 py-3 rounded-2xl shadow-lg font-semibold backdrop-blur-xl border border-white/30 bg-gradient-to-br from-white/60 via-white/30 to-white/10 text-slate-800 flex items-center transition-all animate-fade-in ` +
            (n.type === 'success' ? 'border-green-300/40' : n.type === 'error' ? 'border-red-300/40' : 'border-slate-300/40')
          }
          style={{ boxShadow: '0 8px 32px rgba(15,23,42,0.18)' }}
          onClick={() => removeNotification(n.id)}
        >
          <span className={
            n.type === 'success' ? 'text-green-700' : n.type === 'error' ? 'text-red-700' : 'text-slate-700'
          }>
            {n.message}
          </span>
        </div>
      ))}
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.5s cubic-bezier(.4,0,.2,1);
        }
      `}</style>
    </div>
  );
}
