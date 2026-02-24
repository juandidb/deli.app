import { useEffect, useMemo, useState } from 'react'
import type { User } from '../context/UserContext'
import { updateUserContactInfo } from '../services/profilesApi'

const DEFAULT_MAP_QUERY = '9 de Julio, Buenos Aires'

export type AddressConfirmModalProps = {
  open: boolean
  user: User
  onCompleted: (payload: { address: string; phoneNumber: string }) => void
}

export default function AddressConfirmModal({ open, user, onCompleted }: AddressConfirmModalProps) {
  const [address, setAddress] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setAddress(user.deliveryAddress ?? '')
    setPhoneNumber(user.phoneNumber ?? '')
    setError(null)
  }, [open, user.deliveryAddress, user.phoneNumber])

  const sanitizedAddress = address.trim()
  const sanitizedPhone = phoneNumber.replace(/[^0-9+\s-]/g, '')

  const mapSrc = useMemo(() => {
    const query = sanitizedAddress || DEFAULT_MAP_QUERY
    return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=16&output=embed`
  }, [sanitizedAddress])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!sanitizedAddress) {
      setError('Ingresá una dirección válida.')
      return
    }
    if (!sanitizedPhone) {
      setError('Ingresá un número de contacto.')
      return
    }
    try {
      setSaving(true)
      setError(null)
      await updateUserContactInfo({ userId: user.id, address: sanitizedAddress, phoneNumber: sanitizedPhone })
      onCompleted({ address: sanitizedAddress, phoneNumber: sanitizedPhone })
    } catch (err: any) {
      setError(err?.message ?? 'No se pudo guardar la dirección. Intentalo de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl border border-slate-100 p-6 space-y-5 animate-fadeIn">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">¿Dónde te entregamos?</h2>
            <p className="text-sm text-slate-500">Necesitamos tu dirección y un número de contacto para coordinar los envíos.</p>
          </div>
        </div>

        <form className="space-y-4" onSubmit={handleSave}>
          <label className="text-xs font-semibold text-slate-600">
            Dirección completa
            <input
              className="input mt-1"
              placeholder="Ej: Av. San Martín 1234, 9 de Julio"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />
          </label>

          <label className="text-xs font-semibold text-slate-600">
            Número de contacto (WhatsApp)
            <input
              className="input mt-1"
              placeholder="Ej: +54 9 2317 123456"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              required
            />
          </label>

          <div className="rounded-2xl border border-slate-200 overflow-hidden">
            <iframe
              title="Vista previa de dirección"
              src={mapSrc}
              className="h-64 w-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>

          <p className="text-xs text-slate-500">
            Verificá que el pin sobre el mapa coincida con tu dirección. Si no es correcto, ajustá los datos antes de confirmar.
          </p>

          {error ? <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700">{error}</div> : null}

          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
            >
              {saving ? 'Guardando...' : 'Confirmar dirección'}
            </button>
          </div>
        </form>
      </div>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn { animation: fadeIn 0.25s ease-out; }
      `}</style>
    </div>
  )
}
