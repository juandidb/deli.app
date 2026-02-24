
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { sbSignIn, sbSignInWithGoogle } from '../services/supabaseApi'

export default function LoginModal({ open, onClose }: { open: boolean, onClose: () => void }) {

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loadingGoogle, setLoadingGoogle] = useState(false)
  const [loadingEmail, setLoadingEmail] = useState(false)
  const navigate = useNavigate()

  const handleGoogle = async () => {
    setLoadingGoogle(true)
    try {
      await sbSignInWithGoogle()
      // Supabase redirige automáticamente, pero podrías cerrar el modal si vuelve
      onClose()
    } catch (e) {
      setError('Error al iniciar sesión con Google')
    } finally {
      setLoadingGoogle(false)
    }
  }

  if (!open) return null

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) {
      setError('Completá ambos campos')
      return
    }
    try {
      setLoadingEmail(true)
      setError('')
      const { error: authError } = await sbSignIn(email.trim(), password)
      if (authError) throw authError
      onClose()
      navigate('/')
    } catch (err: any) {
      setError(err?.message || 'No pudimos iniciar sesión. Revisá tus credenciales.')
    } finally {
      setLoadingEmail(false)
    }
  }

  const handleGuest = () => {
    // Si quieres modo invitado, podrías usar context, pero no localStorage
    onClose()
    navigate('/')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="card p-6 w-full max-w-xs space-y-4 relative animate-fadeInUp">
        <button
          className="absolute top-2 right-2 text-slate-400 hover:text-slate-700 text-xl"
          onClick={onClose}
          aria-label="Cerrar"
        >
          ×
        </button>
        <div className="text-lg font-bold text-slate-900 mb-2">Iniciar sesión</div>
        <form className="space-y-4" onSubmit={handleLogin}>
          <input
            className="input"
            type="email"
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
          />
          <input
            className="input"
            type="password"
            placeholder="Contraseña"
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
          {error && <div className="text-xs text-red-500">{error}</div>}
          <button className="btn btn-primary w-full" type="submit" disabled={loadingEmail}>
            {loadingEmail ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>
        <button
          className="btn btn-ghost w-full mt-2"
          type="button"
          onClick={handleGuest}
        >
          Ingresar como invitado
        </button>
        <button
          className="btn btn-ghost w-full mt-2 flex items-center justify-center gap-2 border border-slate-300"
          type="button"
          onClick={handleGoogle}
          disabled={loadingGoogle}
        >
          <img src="/assets/google.svg" alt="Google" className="h-5 w-5" />
          {loadingGoogle ? 'Conectando...' : 'Continuar con Google'}
        </button>
      </div>
    </div>
  )
}
