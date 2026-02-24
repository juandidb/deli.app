import { useState } from 'react';
import { sbSignIn, sbSignUp, sbSignInWithGoogle } from '../services/supabaseApi';
import { useNavigate, Link } from 'react-router-dom';
import { IconMotorbike } from '../components/Icons';
import { Mail, Lock } from 'lucide-react';

export default function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!email || !password || (mode === 'register' && !confirm)) {
      setError('Completa todos los campos.');
      return;
    }
    if (mode === 'register' && password !== confirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setLoading(true);
    const watchdog = setTimeout(() => {
      setLoading(false);
      setError('La autenticación está tardando demasiado. Revisá tu conexión o reintentá.');
    }, 15000);
    try {
      const trimmedEmail = email.trim();
      function racePromise<T>(p: Promise<T>) {
        return Promise.race<T>([
          p,
          new Promise<T>((_, reject) =>
            setTimeout(() => reject(new Error('La solicitud está tardando demasiado. Revisá tu conexión o reintentá.')), 12000)
          ),
        ]);
      }

      if (mode === 'login') {
        const { error } = await racePromise(sbSignIn(trimmedEmail, password));
        if (error) throw error;
        setSuccess('Ingreso exitoso. Redirigiendo...');
        setTimeout(() => navigate('/'), 1200);
      } else {
        const { error } = await racePromise(sbSignUp(trimmedEmail, password));
        if (error) throw error;
        setSuccess('Registro exitoso. Revisa tu email para confirmar la cuenta.');
        setTimeout(() => navigate('/'), 2500);
      }
    } catch (e: any) {
      const detail = e?.message || e?.error_description || 'Error de autenticación.';
      console.error('[auth] Error en autenticación', e);
      setError(detail);
    } finally {
      clearTimeout(watchdog);
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#050508]">
      {/* Animated background gradients */}
      <div className="absolute inset-0">
        <div className="absolute left-1/4 top-0 h-96 w-96 rounded-full bg-emerald-500/20 blur-[120px] animate-pulse" />
        <div className="absolute right-1/4 top-1/3 h-96 w-96 rounded-full bg-teal-500/20 blur-[120px] animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute bottom-0 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-cyan-500/10 blur-[120px] animate-pulse" style={{ animationDelay: '2s' }} />
      </div>

      {/* Grid pattern overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:64px_64px]" />

      {/* Back button */}
      <Link
        to="/"
        className="absolute left-6 top-6 z-10 flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white/80 backdrop-blur-sm transition hover:border-white/20 hover:bg-white/10"
      >
        ← Volver al inicio
      </Link>

      {/* Main content */}
      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-16">
        <div className="w-full max-w-5xl">
          {/* Header */}
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 ring-1 ring-white/10">
              <IconMotorbike size={32} className="text-emerald-400" />
            </div>
            <h1 className="mb-2 bg-gradient-to-r from-white via-white to-white/80 bg-clip-text text-4xl font-bold text-transparent lg:text-5xl">
              Bienvenido a deli.app
            </h1>
            <p className="text-lg text-white/60">
              {mode === 'login' ? 'Ingresá a tu cuenta para continuar' : 'Creá tu cuenta y empezá a pedir'}
            </p>
          </div>

          {/* Auth container */}
          <div className="mx-auto max-w-md">
            {/* Mode tabs */}
            <div className="mb-6 flex gap-2 rounded-2xl border border-white/10 bg-white/5 p-1 backdrop-blur-sm">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setSuccess('');
                }}
                className={`flex-1 rounded-xl px-6 py-3 text-sm font-semibold transition ${
                  mode === 'login'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                Ingresar
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                  setSuccess('');
                }}
                className={`flex-1 rounded-xl px-6 py-3 text-sm font-semibold transition ${
                  mode === 'register'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                Registrarse
              </button>
            </div>

            {/* Auth card */}
            <div className="rounded-3xl border border-white/10 bg-[#0a0a0f]/90 p-8 backdrop-blur-xl shadow-[0_20px_80px_rgba(0,0,0,0.5)]">
              {/* Google button */}
              <button
                type="button"
                onClick={async () => {
                  setError('');
                  setSuccess('');
                  setLoading(true);
                  try {
                    const { error } = await sbSignInWithGoogle();
                    if (error) throw error;
                  } catch (e: any) {
                    setError(e.message || 'Error con Google.');
                  } finally {
                    setLoading(false);
                  }
                }}
                disabled={loading}
                className="group relative mb-6 flex w-full items-center justify-center gap-3 overflow-hidden rounded-2xl border border-white/15 bg-white px-6 py-3.5 font-semibold text-slate-900 transition hover:border-white/30 hover:shadow-[0_8px_30px_rgba(255,255,255,0.15)] disabled:opacity-50"
              >
                <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="h-5 w-5" />
                <span>Continuar con Google</span>
              </button>

              {/* Divider */}
              <div className="relative mb-6 flex items-center">
                <div className="flex-1 border-t border-white/10" />
                <span className="px-4 text-xs font-medium text-white/40">O CON EMAIL</span>
                <div className="flex-1 border-t border-white/10" />
              </div>

              {/* Email form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-white/80">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/40" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-12 pr-4 text-white placeholder-white/40 outline-none ring-emerald-500/50 transition focus:border-emerald-500/50 focus:ring-2"
                      placeholder="tu@email.com"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-white/80">Contraseña</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/40" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-12 pr-4 text-white placeholder-white/40 outline-none ring-emerald-500/50 transition focus:border-emerald-500/50 focus:ring-2"
                      placeholder="••••••••"
                      required
                    />
                  </div>
                </div>

                {mode === 'register' && (
                  <div>
                    <label className="mb-2 block text-sm font-medium text-white/80">Confirmar contraseña</label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/40" />
                      <input
                        type="password"
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-12 pr-4 text-white placeholder-white/40 outline-none ring-emerald-500/50 transition focus:border-emerald-500/50 focus:ring-2"
                        placeholder="••••••••"
                        required
                      />
                    </div>
                  </div>
                )}

                {error && (
                  <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                    {error}
                  </div>
                )}

                {success && (
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
                    {success}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-6 py-3.5 font-semibold text-white shadow-[0_10px_40px_rgba(16,185,129,0.3)] transition hover:shadow-[0_15px_50px_rgba(16,185,129,0.4)] disabled:opacity-50"
                >
                  {loading
                    ? mode === 'login'
                      ? 'Ingresando...'
                      : 'Registrando...'
                    : mode === 'login'
                    ? 'Ingresar'
                    : 'Crear cuenta'}
                </button>
              </form>

              {mode === 'login' && (
                <div className="mt-4 text-center">
                  <button
                    type="button"
                    className="text-sm text-white/60 transition hover:text-emerald-400"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
              )}
            </div>

            {/* Footer note */}
            <p className="mt-6 text-center text-sm text-white/40">
              Al continuar, aceptás nuestros{' '}
              <a href="#" className="text-emerald-400 hover:underline">
                términos y condiciones
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
