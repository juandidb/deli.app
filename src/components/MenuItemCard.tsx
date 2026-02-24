/* Card de plato — premium dark theme */

import { useEffect, useRef, useState } from 'react'

import { PlusCircle, CheckCircle2 } from 'lucide-react'
import { formatNumber } from '../utils/formatNumber'
import type { MenuItem } from '../types/domain'

export default function MenuItemCard({
  item,
  onAdd,
  disabled,
  justAdded,
  quantityInCart,
}: {
  item: MenuItem
  onAdd: (selectedExtras?: string[]) => void
  disabled?: boolean
  justAdded?: boolean
  quantityInCart?: number
}) {
  const qty = quantityInCart ?? 0
  const prevQtyRef = useRef(qty)
  const [bump, setBump] = useState(false)
  const [selectedExtras, setSelectedExtras] = useState<string[]>([])

  useEffect(() => {
    const prev = prevQtyRef.current
    if (qty !== prev) {
      setBump(true)
      window.setTimeout(() => setBump(false), 220)
      prevQtyRef.current = qty
    }
  }, [qty])

  const handleExtraChange = (extraId: string) => {
    setSelectedExtras((prev) =>
      prev.includes(extraId) ? prev.filter((id) => id !== extraId) : [...prev, extraId]
    )
  }

  return (
    <div className="group rounded-2xl border border-white/10 bg-gradient-to-b from-white/5 to-transparent p-4 backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.08]">
      <div className="flex gap-4">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl ring-2 ring-white/10 transition-all group-hover:ring-emerald-400/30 lg:h-24 lg:w-24">
          <img
            src={item.image || '/assets/menu/placeholder.svg'}
            alt={item.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
            loading="lazy"
          />
          {!item.available && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
              <span className="text-xs font-semibold text-rose-400">Agotado</span>
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h4 className="text-base font-semibold text-white group-hover:text-emerald-400 transition-colors">{item.name}</h4>
              {item.description && (
                <p className="mt-1 text-sm text-white/50 line-clamp-2">{item.description}</p>
              )}
            </div>

            <div className="shrink-0 text-lg font-bold tabular-nums text-emerald-400">
              ${formatNumber(item.price)}
            </div>
          </div>

          {/* Extras disponibles */}
          {item.extras && item.extras.length > 0 && (
            <div className="mt-3">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/40">Extras</div>
              <div className="flex flex-wrap gap-2">
                {item.extras.map((extra) => {
                  const selected = selectedExtras.includes(extra.id)
                  return (
                    <button
                      key={extra.id}
                      type="button"
                      onClick={() => handleExtraChange(extra.id)}
                      className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                        selected
                          ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.3)]'
                          : 'border-white/20 bg-white/5 text-white/70 hover:border-emerald-400/50 hover:bg-emerald-500/10 hover:text-emerald-400'
                      }`}
                      aria-pressed={selected}
                    >
                      {extra.name}
                      <span className="font-semibold">+${formatNumber(extra.price)}</span>
                      {selected && <CheckCircle2 className="h-3.5 w-3.5" />}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="text-xs">
              {!item.available ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/50 bg-rose-500/10 px-3 py-1 font-medium text-rose-400">
                  No disponible
                </span>
              ) : justAdded ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/50 bg-emerald-500/20 px-3 py-1 font-medium text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Agregado
                </span>
              ) : qty > 0 ? (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-semibold text-white transition-transform duration-200 ${
                    bump ? 'scale-110' : 'scale-100'
                  }`}
                >
                  ×{qty} en carrito
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 font-medium text-white/50">
                  Disponible
                </span>
              )}
            </div>

            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-[0_8px_24px_rgba(16,185,129,0.3)] transition hover:scale-110 hover:shadow-[0_12px_32px_rgba(16,185,129,0.4)] focus:outline-none focus:ring-2 focus:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-30"
              onClick={() => onAdd(selectedExtras)}
              disabled={disabled || !item.available}
              aria-label={justAdded ? 'Agregado' : 'Agregar al carrito'}
            >
              {justAdded ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <PlusCircle className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Hover glow effect */}
      <div
        className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ boxShadow: 'inset 0 0 40px rgba(16,185,129,0.08)' }}
      />
    </div>
  )
}
