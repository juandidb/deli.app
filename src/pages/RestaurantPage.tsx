/* 1!Detalle: menú del restaurante + agregar al carrito. */

import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import MenuItemCard from '../components/MenuItemCard'
import { IconArrowLeft } from '../components/Icons'
import { useCart } from '../context/CartContext'
import { useUI } from '../context/UIContext'
import { getRestaurantById } from '../services/api'
import type { Restaurant } from '../types/domain'
import { isOpenNow } from '../utils/hours'

export default function RestaurantPage() {
  const { id } = useParams()
  const { addItem, state, total } = useCart()
  const { setCartOpen } = useUI()
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [justAddedItemId, setJustAddedItemId] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    if (!id) return
    setError(null)
    setRestaurant(null)
    getRestaurantById(id)
      .then((r) => {
        if (!alive) return
        if (!r) {
          setError('No encontramos este restaurante. Verificá el enlace e intentá nuevamente.')
          setRestaurant(null)
          return
        }
        setRestaurant(r)
      })
      .catch((e) => {
        if (!alive) return
        setRestaurant(null)
        setError(e instanceof Error ? e.message : 'No se pudo cargar el restaurante. Intentá otra vez en unos segundos.')
      })
    return () => {
      alive = false
    }
  }, [id])

  const open = useMemo(() => (restaurant ? isOpenNow(restaurant.hours) : true), [restaurant])

  const cartCount = useMemo(() => state.items.reduce((acc, it) => acc + it.quantity, 0), [state.items])
  const cartForThisRestaurant = state.restaurantId === null || (restaurant ? state.restaurantId === restaurant.id : true)

  const qtyByItemId = useMemo(() => {
    const map: Record<string, number> = {}
    for (const it of state.items) map[it.itemId] = it.quantity
    return map
  }, [state.items])

  const groupedMenu = useMemo(() => {
    if (!restaurant) return [] as Array<{ category: string; items: Restaurant['menu'] }>
    const bucket: Record<string, Restaurant['menu']> = {}
    restaurant.menu.forEach((item) => {
      const cat = item.category || 'Otros'
      bucket[cat] = bucket[cat] ? [...bucket[cat], item] : [item]
    })

    const declared = restaurant.categories || []
    const extras = Object.keys(bucket)
      .filter((c) => !declared.includes(c))
      .sort((a, b) => a.localeCompare(b))
    const ordered = [...declared, ...extras].filter((c) => bucket[c]?.length)

    return ordered.map((category) => ({ category, items: bucket[category] }))
  }, [restaurant])

  if (!restaurant) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-white/10 bg-[#0a0a0f]/80 p-10 backdrop-blur-xl">
          <span className="block h-12 w-12 animate-spin rounded-full border-[3px] border-white/10 border-t-emerald-400" />
          <div className="text-center">
            <p className="text-base font-semibold text-white">Cargando menú…</p>
            <p className="mt-1 text-sm text-white/50">Estamos trayendo los platos.</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Link to="/" className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white/80 backdrop-blur-sm transition hover:border-white/20 hover:bg-white/10">
        <IconArrowLeft className="h-4 w-4" />
        Volver
      </Link>

      <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-b from-white/5 to-transparent backdrop-blur-sm">
        <div className="relative h-56 w-full overflow-hidden bg-[#0f1419] lg:h-72">
          <img src={restaurant.image} alt={restaurant.name} className="h-full w-full object-cover opacity-80" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0f] via-[#0a0a0f]/80 to-transparent" aria-hidden="true" />
          <span
            className={`absolute left-6 top-6 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur ${
              open ? 'border-emerald-500/50 bg-emerald-500/20' : 'border-rose-500/50 bg-rose-500/20'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${open ? 'bg-emerald-400' : 'bg-rose-400'}`} />
            {open ? 'Abierto' : 'Cerrado'}
          </span>

          <div className="absolute bottom-6 left-6 right-6 text-white drop-shadow-lg">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 text-2xl font-bold leading-tight lg:text-3xl">{restaurant.name}</div>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {restaurant.categories.map((cat, i) => (
                <span key={i} className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur">
                  {cat}
                </span>
              ))}
            </div>
            <div className="mt-2 text-sm text-white/70">{restaurant.address}</div>
          </div>
        </div>

        <div className="grid gap-6 p-6 lg:grid-cols-[2fr,1fr] lg:p-8">
          <div className="text-sm text-white/70">
            <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-white/40">Horario</div>
            <div className="mt-2 text-lg font-semibold text-white">{restaurant.hours}</div>
            <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs text-white/50">Todos los envíos siguen la planificación premium: comunicación clara y entregas cuidadas.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:w-full lg:max-w-sm lg:justify-self-end">
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm">
              <div className="text-xs text-white/50">Platos en carta</div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-emerald-400">{restaurant.menu.length}</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm">
              <div className="text-xs text-white/50">Categorías</div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-emerald-400">{restaurant.categories.length}</div>
            </div>
          </div>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-rose-500/50 bg-rose-500/10 p-4 text-sm text-rose-400">
          {error}
        </div>
      ) : null}

      <div className="space-y-8">
        {groupedMenu.map((group) => (
          <section key={group.category} aria-label={`Categoría ${group.category}`}>
            <div className="mb-4 flex items-end justify-between gap-2">
              <div>
                <div className="text-lg font-bold text-white">{group.category}</div>
                <div className="mt-1 text-sm text-white/50">{group.items.length} plato{group.items.length === 1 ? '' : 's'}</div>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {group.items.map((item) => (
                <MenuItemCard
                  key={item.id}
                  item={item}
                  justAdded={justAddedItemId === item.id}
                  quantityInCart={qtyByItemId[item.id] ?? 0}
                  onAdd={() => {
                    const wasEmpty = state.items.length === 0
                    const res = addItem({
                      restaurantId: restaurant.id,
                      item: { id: item.id, name: item.name, price: item.price, image: item.image },
                    })
                    if (!res.ok) setError(res.error)
                    else {
                      setError(null)
                      setJustAddedItemId(item.id)
                      setToast(`Agregado: ${item.name}`)
                      if (wasEmpty) {
                        window.setTimeout(() => setCartOpen(true), 150)
                      }
                      window.setTimeout(() => setJustAddedItemId(null), 900)
                      window.setTimeout(() => setToast(null), 1800)
                    }
                  }}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      {toast ? (
        <div
          className="fixed bottom-20 left-0 right-0 z-30 mx-auto w-full max-w-md px-4"
          aria-live="polite"
          role="status"
        >
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/50 bg-emerald-500/10 px-4 py-3 text-sm text-white shadow-[0_20px_50px_rgba(16,185,129,0.3)] backdrop-blur-xl">
            <div className="min-w-0 truncate font-medium">{toast}</div>
            <button
              type="button"
              className="shrink-0 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-600"
              onClick={() => setCartOpen(true)}
            >
              Ver carrito
            </button>
          </div>
        </div>
      ) : null}

      {cartCount > 0 && cartForThisRestaurant ? (
        <div className="fixed bottom-20 left-0 right-0 z-20 mx-auto w-full max-w-md px-4">
          <button
            type="button"
            className="flex w-full items-center justify-between rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-4 text-left font-semibold text-white shadow-[0_20px_50px_rgba(16,185,129,0.4)] transition hover:shadow-[0_25px_60px_rgba(16,185,129,0.5)]"
            onClick={() => setCartOpen(true)}
            aria-label="Ver carrito"
          >
            <span>
              {cartCount} item{cartCount === 1 ? '' : 's'} · Total ${total}
            </span>
            <span className="rounded-xl bg-white/20 px-4 py-2 text-sm backdrop-blur-sm">Ver</span>
          </button>
        </div>
      ) : null}
    </div>
  )
}
