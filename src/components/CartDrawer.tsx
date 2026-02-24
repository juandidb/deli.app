import { formatNumber } from '../utils/formatNumber'
/* Drawer accesible del carrito + checkout + confirmación. */

import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { getRestaurantById } from '../services/api'
import type { OrderDraft, Restaurant } from '../types/domain'
import { useCart } from '../context/CartContext'
import { useUser } from '../context/UserContext'
import { useOrders } from '../context/OrdersContext'
import { useNotification } from '../context/NotificationContext'
import CheckoutForm from './CheckoutForm'
import CheckoutConfirm from './CheckoutConfirm'

type Step = 'cart' | 'checkout' | 'confirm'

export default function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, removeItem, setQuantity, setNote, clear, total } = useCart()
  const { user } = useUser()
  const { createOrder } = useOrders()
  const { addNotification } = useNotification()
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [step, setStep] = useState<Step>('cart')
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState<OrderDraft>({ customerName: '', customerAddress: '', generalNote: '', paymentMethod: 'efectivo' })

  useEffect(() => {
    if (!open) {
      setStep('cart')
      setError(null)
      return
    }

    const id = state.restaurantId
    if (!id) {
      setRestaurant(null)
      return
    }

    let alive = true
    setError(null)
    getRestaurantById(id)
      .then((r) => {
        if (!alive) return
        if (!r) {
          setRestaurant(null)
          setError('No encontramos datos del restaurante. Cerrá y reintentá en unos segundos.')
          return
        }
        setRestaurant(r)
      })
      .catch((e) => {
        if (!alive) return
        setRestaurant(null)
        setError(e instanceof Error ? e.message : 'No pudimos cargar el restaurante. Intentá nuevamente.')
      })
    return () => {
      alive = false
    }
  }, [open, state.restaurantId])

  useEffect(() => {
    if (!user) {
      setStep('cart')
    }
  }, [user])

  const hasItems = state.items.length > 0
  const canCheckout = hasItems && Boolean(user)

  const readyToSend = useMemo(() => {
    if (!restaurant) return null
    return {
      customerName: draft.customerName.trim(),
      customerAddress: draft.customerAddress.trim(),
      restaurant,
      total,
      generalNote: draft.generalNote,
      paymentMethod: draft.paymentMethod,
    }
  }, [draft.customerAddress, draft.customerName, draft.generalNote, draft.paymentMethod, restaurant, total])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-40">
      <button
        type="button"
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Cerrar carrito"
      />
      <section className="absolute bottom-0 left-0 right-0 mx-auto w-full max-w-md rounded-t-3xl border-t border-white/10 bg-[#0a0a0f]/98 p-6 backdrop-blur-xl shadow-[0_-20px_60px_rgba(0,0,0,0.5)]">
        <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-white/20" />
        <div className="flex items-center justify-between">
          <div>
            <div className="text-lg font-bold text-white">Carrito</div>
            <div className="mt-1 text-sm text-white/50">{restaurant ? restaurant.name : '—'}</div>
          </div>
          <button 
            type="button" 
            className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white/80 transition hover:border-white/25 hover:bg-white/10" 
            onClick={onClose}
          >
            Cerrar
          </button>
        </div>

        {error ? (
          <div className="mt-4 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </div>
        ) : null}

        {step === 'cart' ? (
          <div className="mt-6">
            {state.items.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/5 to-transparent p-8 text-center backdrop-blur-sm">
                <div className="text-5xl">🛒</div>
                <div className="mt-3 font-semibold text-white">Tu carrito está vacío</div>
                <div className="mt-2 text-sm text-white/50">Agregá platos para continuar al checkout.</div>
              </div>
            ) : (
              <div className="grid gap-3">
                {state.items.map((it) => (
                  <div key={it.itemId} className="group rounded-2xl border border-white/10 bg-gradient-to-b from-white/5 to-transparent p-4 backdrop-blur-sm transition hover:border-white/20">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-1 gap-3">
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl ring-2 ring-white/10">
                          <img
                            src={it.image || '/assets/menu/placeholder.svg'}
                            alt={it.name}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-white">{it.name}</div>
                          {it.extras && it.extras.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {it.extras.map(extra => (
                                <span key={extra.id} className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-400">
                                  +{extra.name} <span className="font-semibold">${formatNumber(extra.price)}</span>
                                </span>
                              ))}
                            </div>
                          )}
                          <div className="mt-1.5 text-xs text-white/50">
                            <span className="tabular-nums">${formatNumber(it.unitPrice)}</span>
                            {it.extras && it.extras.length > 0 && (
                              <>
                                {' '}+
                                <span className="tabular-nums text-emerald-400">${formatNumber(it.extras.reduce((sum, e) => sum + e.price, 0))}</span>
                              </>
                            )}
                            {' '}· Subtotal:{' '}
                            <span className="tabular-nums text-white">${formatNumber((it.unitPrice + (it.extras ? it.extras.reduce((sum, e) => sum + e.price, 0) : 0)) * it.quantity)}</span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="shrink-0 rounded-full border border-rose-500/50 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-400 transition hover:bg-rose-500/20"
                        onClick={() => removeItem(it.itemId)}
                      >
                        Quitar
                      </button>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      <label className="text-xs font-medium text-white/50" htmlFor={`qty-${it.itemId}`}>
                        Cantidad
                      </label>

                      <button
                        type="button"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-white/5 text-lg font-semibold text-white transition hover:bg-white/10"
                        onClick={() => setQuantity(it.itemId, it.quantity - 1)}
                        aria-label={`Disminuir cantidad de ${it.name}`}
                      >
                        −
                      </button>

                      <input
                        id={`qty-${it.itemId}`}
                        type="number"
                        min={1}
                        className="w-16 rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-center text-sm font-semibold text-white backdrop-blur-sm focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20"
                        value={it.quantity}
                        onChange={(e) => setQuantity(it.itemId, Number(e.target.value))}
                      />

                      <button
                        type="button"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-white/5 text-lg font-semibold text-white transition hover:bg-white/10"
                        onClick={() => setQuantity(it.itemId, it.quantity + 1)}
                        aria-label={`Aumentar cantidad de ${it.name}`}
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 flex items-center justify-between rounded-2xl border border-white/10 bg-gradient-to-r from-white/5 to-transparent p-4 backdrop-blur-sm">
              <div className="text-base font-bold text-white">
                Total: <span className="tabular-nums text-emerald-400">${formatNumber(total)}</span>
              </div>
              <button
                type="button"
                className="rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-medium text-white/70 transition hover:border-white/30 hover:bg-white/10 hover:text-white disabled:opacity-30"
                onClick={() => clear()}
                disabled={state.items.length === 0}
              >
                Vaciar
              </button>
            </div>

            <div className="mt-6">
              <button
                type="button"
                className="w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-6 py-4 text-base font-semibold text-white shadow-[0_10px_40px_rgba(16,185,129,0.3)] transition hover:shadow-[0_14px_50px_rgba(16,185,129,0.4)] disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={() => {
                  if (!hasItems) return
                  if (!user) {
                    setError('Iniciá sesión para continuar con el pedido.')
                    return
                  }
                  setStep('checkout')
                }}
                disabled={!canCheckout}
              >
                Continuar al checkout
              </button>
              {!user ? (
                <div className="mt-4 rounded-2xl border border-blue-400/30 bg-blue-500/10 p-4 text-xs text-blue-200">
                  Navegás como invitado. <Link className="font-semibold text-blue-300 underline" to="/ingreso">Iniciá sesión</Link> para enviar pedidos.
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {step === 'checkout' ? (
          <CheckoutForm
            items={state.items}
            draft={draft}
            onDraftChange={setDraft}
            onSetNote={setNote}
            onBack={() => setStep('cart')}
            onContinue={() => setStep('confirm')}
          />
        ) : null}

        {step === 'confirm' ? (
          <CheckoutConfirm
            restaurant={restaurant}
            items={state.items}
            total={total}
            draft={draft}
            onBack={() => setStep('checkout')}
            onSend={() => {
              setError(null)

              if (state.items.length === 0) {
                setError('No podés enviar un carrito vacío')
                return
              }

              if (!user) {
                setError('Tenés que iniciar sesión para enviar un pedido')
                setStep('cart')
                return
              }

              if (!draft.customerName.trim() || !draft.customerAddress.trim()) {
                setError('Por favor completá nombre y dirección para enviar el pedido')
                return
              }

              if (!restaurant || !readyToSend) {
                setError('No se pudo preparar el pedido. Intentá de nuevo.')
                return
              }

              createOrder({
                restaurantId: restaurant.id,
                restaurantName: restaurant.name,
                items: state.items,
                total,
                customerName: readyToSend.customerName,
                customerAddress: readyToSend.customerAddress,
                paymentMethod: readyToSend.paymentMethod,
                generalNote: readyToSend.generalNote,
                customerEmail: user.email,
              })

              clear()
              addNotification('Pedido enviado. Esperá la confirmación del restaurante.', 'success')
              setStep('cart')
              onClose()
            }}
          />
        ) : null}
      </section>
    </div>
  )
}
