import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import type { MenuExtra, MenuItem, Restaurant } from '../types/domain'
import { isSupabaseConfigured } from '../services/supabaseClient'
import { useUser } from '../context/UserContext'
import { useOrders } from '../context/OrdersContext'
import {
  sbDeleteMenuItem,
  sbDeleteRestaurant,
  sbGetAllRestaurantsForAdmin,
  sbGetMyRestaurants,
  sbUploadCoverImage,
  sbUploadMenuImage,
  sbUpsertMenuItem,
  sbUpsertRestaurant,
} from '../services/supabaseApi'

import { quickCategoryValues } from '../data/quickCategories'
import { canonicalCategoryLabel, canonicalizeCategoryList, parseCategoriesText, resolveMenuCategory } from '../utils/categories'

function newId(prefix: string) {
  return `${prefix}${Math.random().toString(16).slice(2, 10)}`
}

type HoursSlot = { from: string; to: string }

function normalizeTime(value: string): string {
  if (!value) return ''
  const [h = '00', m = '00'] = value.split(':')
  const hour = Math.min(23, Math.max(0, Number(h)))
  const min = Math.min(59, Math.max(0, Number(m)))
  return `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`
}

function parseHoursSlots(raw: string): HoursSlot[] {
  const matches = raw.match(/\b\d{1,2}:\d{2}\b/g) ?? []
  const slots: HoursSlot[] = []
  for (let i = 0; i < matches.length; i += 2) {
    const from = normalizeTime(matches[i])
    const to = normalizeTime(matches[i + 1] ?? matches[i])
    slots.push({ from, to })
  }
  if (slots.length === 0) return [{ from: '09:00', to: '18:00' }]
  return slots
}

function formatHoursSlots(slots: HoursSlot[]): string {
  return slots
    .map((slot) => `${slot.from}-${slot.to}`)
    .join('  -  ')
}

function formatError(e: unknown): string {
  if (e instanceof Error) return e.message
  if (e && typeof e === 'object') {
    // handle common Supabase error shapes
    try {
      // @ts-ignore
      const obj = e as any
      if (obj?.message) return String(obj.message)
      if (obj?.error) return String(obj.error?.message ?? obj.error)
      return JSON.stringify(obj, Object.getOwnPropertyNames(obj))
    } catch {
      return String(e)
    }
  }
  return String(e)
}

export default function AdminPage() {
  const supabaseAvailable = isSupabaseConfigured()
  const { user, loading: userLoading, logout } = useUser()
  const { orders, updateOrderStatus } = useOrders()

  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [selectedId, setSelectedId] = useState<string>('')
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [categoriesDraftByRestaurantId, setCategoriesDraftByRestaurantId] = useState<Record<string, string>>({})
  const [hoursDraftByRestaurantId, setHoursDraftByRestaurantId] = useState<Record<string, HoursSlot[]>>({})
  const [hasLoadedInitial, setHasLoadedInitial] = useState(false)
  const [draftRestaurantIds, setDraftRestaurantIds] = useState<string[]>([])

  const isAdmin = user?.role === 'admin'
  const isRestaurantRole = user?.role === 'restaurant'
  const canManageRestaurants = Boolean(user && (user.role === 'restaurant' || isAdmin))
  const reachedRestaurantLimit = isRestaurantRole && restaurants.length >= 1
  const restaurantOrders = useMemo(() => {
    if (!selectedId) return []
    return orders.filter((o) => o.restaurantId === selectedId)
  }, [orders, selectedId])

  const selected = useMemo(() => restaurants.find((r) => r.id === selectedId) ?? null, [restaurants, selectedId])
  const isDraftSelected = useMemo(
    () => (selected ? draftRestaurantIds.includes(selected.id) : false),
    [selected, draftRestaurantIds],
  )
  const hoursSlots = selected ? hoursDraftByRestaurantId[selected.id] ?? parseHoursSlots(selected.hours) : []
  const categoryOptions = useMemo(() => {
    const defaults = [...quickCategoryValues]
    if (!selected) return defaults
    const normalized = canonicalizeCategoryList(selected.categories ?? [])
    for (const cat of normalized) {
      if (!cat || cat.toLowerCase() === 'otros') continue
      if (!defaults.includes(cat)) defaults.push(cat)
    }
    return defaults
  }, [selected])

  useEffect(() => {
    if (!selected) return
    setCategoriesDraftByRestaurantId((prev) => {
      if (prev[selected.id] != null) return prev
      return { ...prev, [selected.id]: selected.categories.join(', ') }
    })
  }, [selected])

  useEffect(() => {
    if (!selected) return
    setHoursDraftByRestaurantId((prev) => {
      const parsed = parseHoursSlots(selected.hours)
      const existing = prev[selected.id]
      if (!existing) {
        return { ...prev, [selected.id]: parsed }
      }
      if (formatHoursSlots(existing) !== formatHoursSlots(parsed)) {
        return { ...prev, [selected.id]: parsed }
      }
      return prev
    })
  }, [selected])

  async function fetchRestaurantsForCurrentUser() {
    return isAdmin ? sbGetAllRestaurantsForAdmin() : sbGetMyRestaurants()
  }

  // Reset initial load flag if the logged user changes
  useEffect(() => {
    setHasLoadedInitial(false)
  }, [user?.id])

  useEffect(() => {
    let alive = true
    async function init() {
      if (!supabaseAvailable || !user || !canManageRestaurants) {
        setRestaurants([])
        setSelectedId('')
        return
      }
      if (hasLoadedInitial) return
      try {
        const mine = await fetchRestaurantsForCurrentUser()
        if (!alive) return
        setRestaurants(mine)
        setSelectedId(mine[0]?.id ?? '')
        setHasLoadedInitial(true)
      } catch (e) {
        if (!alive) return
        setNotice(`Error al conectar con Supabase: ${formatError(e)}`)
      }
    }
    init()
    return () => {
      alive = false
    }
  }, [supabaseAvailable, user, canManageRestaurants, isAdmin, hasLoadedInitial])

  function updateRestaurant(patch: Partial<Restaurant>) {
    if (!selected) return
    setRestaurants((prev) => prev.map((r) => (r.id === selected.id ? { ...r, ...patch } : r)))
  }

  function updateMenuItem(itemId: string, patch: Partial<MenuItem>) {
    if (!selected) return
    setRestaurants((prev) =>
      prev.map((r) => {
        if (r.id !== selected.id) return r
        return { ...r, menu: r.menu.map((m) => (m.id === itemId ? { ...m, ...patch } : m)) }
      }),
    )
  }

  function addExtraToMenuItem(itemId: string) {
    if (!selected) return
    const extra: MenuExtra = { id: newId('extra'), name: '', price: 0 }
    setRestaurants((prev) =>
      prev.map((r) => {
        if (r.id !== selected.id) return r
        return {
          ...r,
          menu: r.menu.map((m) => (m.id === itemId ? { ...m, extras: [...(m.extras ?? []), extra] } : m)),
        }
      }),
    )
    setNotice('Extra agregado. Completá nombre y precio.')
  }

  function updateMenuItemExtra(itemId: string, extraId: string, patch: Partial<MenuExtra>) {
    if (!selected) return
    setRestaurants((prev) =>
      prev.map((r) => {
        if (r.id !== selected.id) return r
        return {
          ...r,
          menu: r.menu.map((m) => {
            if (m.id !== itemId) return m
            const nextExtras = (m.extras ?? []).map((ex) => (ex.id === extraId ? { ...ex, ...patch } : ex))
            return { ...m, extras: nextExtras }
          }),
        }
      }),
    )
  }

  function removeExtraFromMenuItem(itemId: string, extraId: string) {
    if (!selected) return
    setRestaurants((prev) =>
      prev.map((r) => {
        if (r.id !== selected.id) return r
        return {
          ...r,
          menu: r.menu.map((m) => {
            if (m.id !== itemId) return m
            const nextExtras = (m.extras ?? []).filter((ex) => ex.id !== extraId)
            return { ...m, extras: nextExtras }
          }),
        }
      }),
    )
  }

  function addRestaurant() {
    if (reachedRestaurantLimit) {
      setNotice('Solo podés tener un restaurante por cuenta.')
      return
    }
    const id = newId('rest')
    const draft: Restaurant = {
      id,
      name: '',
      categories: [],
      phone: '+549',
      address: '',
      hours: '',
      image: '',
      menu: [],
    }
    setRestaurants((prev) => [draft, ...prev])
    setSelectedId(id)
    setCategoriesDraftByRestaurantId((prev) => ({ ...prev, [id]: '' }))
    setDraftRestaurantIds((prev) => [...prev, id])
    setNotice('Restaurante creado. Editá los datos y guardá.')
  }

  function updateHoursSlots(nextSlots: HoursSlot[]) {
    if (!selected) return
    setHoursDraftByRestaurantId((prev) => ({ ...prev, [selected.id]: nextSlots }))
    updateRestaurant({ hours: formatHoursSlots(nextSlots) })
  }

  function changeHoursSlot(index: number, field: keyof HoursSlot, value: string) {
    if (!selected) return
    const slots = hoursDraftByRestaurantId[selected.id] ?? parseHoursSlots(selected.hours)
    const normalized = normalizeTime(value)
    const next = slots.map((slot, i) => (i === index ? { ...slot, [field]: normalized } : slot))
    updateHoursSlots(next)
  }

  function addHoursSlot() {
    if (!selected) return
    const slots = hoursDraftByRestaurantId[selected.id] ?? parseHoursSlots(selected.hours)
    if (slots.length >= 3) return
    const last = slots[slots.length - 1] ?? { from: '09:00', to: '18:00' }
    const base = last.to || last.from || '09:00'
    const nextSlot: HoursSlot = { from: base, to: base }
    updateHoursSlots([...slots, nextSlot])
  }

  function removeHoursSlot(index: number) {
    if (!selected) return
    const slots = hoursDraftByRestaurantId[selected.id] ?? parseHoursSlots(selected.hours)
    if (slots.length <= 1) return
    const next = slots.filter((_, i) => i !== index)
    updateHoursSlots(next)
  }

  function deleteSelectedRestaurant() {
    if (!selected) return
    const ok = window.confirm(`¿Eliminar ${selected.name}?`) 
    if (!ok) return
    setNotice('Eliminando en Supabase...')
    setBusy(true)
    sbDeleteRestaurant(selected.id)
      .then(async () => {
        const mine = await fetchRestaurantsForCurrentUser()
        setRestaurants(mine)
        setSelectedId(mine[0]?.id ?? '')
        setNotice('Restaurante eliminado.')
      })
      .catch((e) => setNotice(`No se pudo eliminar: ${formatError(e)}`))
      .finally(() => setBusy(false))
  }

  function addMenuItem() {
    if (!selected) return
    const item: MenuItem = {
      id: newId('item'),
      name: '',
      price: 0,
      description: '',
      available: true,
      category: '',
      image: '',
      extras: [],
    }
    setRestaurants((prev) => prev.map((r) => (r.id === selected.id ? { ...r, menu: [item, ...r.menu] } : r)))
    setNotice('Plato agregado. Editalo y guardá.')
  }

  function deleteMenuItem(itemId: string) {
    if (!selected) return
    setBusy(true)
    sbDeleteMenuItem(itemId)
      .then(async () => {
        const mine = await fetchRestaurantsForCurrentUser()
        setRestaurants(mine)
        setSelectedId((prev) => prev || mine[0]?.id || '')
        setNotice('Plato eliminado.')
      })
      .catch((e) => setNotice(`No se pudo eliminar plato: ${formatError(e)}`))
      .finally(() => setBusy(false))
  }

  function handleOrderDecision(orderId: string, status: 'aceptado' | 'rechazado') {
    updateOrderStatus(orderId, status)
    setNotice(status === 'aceptado' ? 'Pedido aceptado.' : 'Pedido rechazado.')
  }

  function startUploadMenuItemImage(itemId: string, file: File) {
    if (!selected) return
    // Subimos la imagen original directamente (sin recorte)
    performUploadMenuItemImage(itemId, file)
  }

  function handleMenuCategoryChange(itemId: string, rawValue: string) {
    if (!selected) return
    const canonical = canonicalCategoryLabel(rawValue)
    if (!canonical) return
    updateMenuItem(itemId, { category: canonical })

    if (canonical.toLowerCase() === 'otros') return

    const current = selected.categories ?? []
    const nextList = canonicalizeCategoryList([...current, canonical])
    if (nextList.length === current.length) return

    updateRestaurant({ categories: nextList })
    setCategoriesDraftByRestaurantId((prev) => ({
      ...prev,
      [selected.id]: nextList.join(', '),
    }))
  }

  function startUploadCover(file: File) {
    if (!selected) return
    // Subimos la imagen original directamente (sin recorte)
    performUploadCover(file)
  }

  function performUploadMenuItemImage(itemId: string, file: File) {
    if (!selected) return
    setBusy(true)
    sbUploadMenuImage({ restaurantId: selected.id, itemId, file })
      .then((publicUrl) => {
        updateMenuItem(itemId, { image: publicUrl })
        setNotice('Imagen subida a Supabase Storage.')
      })
      .catch((e) => setNotice(`No se pudo subir imagen: ${formatError(e)}`))
      .finally(() => setBusy(false))
  }

  function performUploadCover(file: File) {
    if (!selected) return
    setBusy(true)
    sbUploadCoverImage({ restaurantId: selected.id, file })
      .then((publicUrl) => {
        updateRestaurant({ image: publicUrl })
        setNotice('Portada subida a Supabase Storage.')
      })
      .catch((e) => setNotice(`No se pudo subir portada: ${formatError(e)}`))
      .finally(() => setBusy(false))
  }

  function save() {
    if (!user || !canManageRestaurants) {
      setNotice('Tenés que iniciar sesión para guardar en Supabase.')
      return
    }
    setBusy(true)
    ;(async () => {
      for (const r of restaurants) {
        if (!r.name.trim()) throw new Error('Completá el nombre del restaurante antes de guardar.')
        const draftCategories = categoriesDraftByRestaurantId[r.id]
        const categories = draftCategories != null ? parseCategoriesText(draftCategories) : r.categories
        await sbUpsertRestaurant({ ...r, categories })
        for (const item of r.menu) {
          if (!item.name.trim()) throw new Error('Completá el nombre del plato antes de guardar.')
          const extras = (item.extras ?? []).map((ex) => {
            if (!ex.name.trim()) throw new Error('Completá el nombre de cada extra antes de guardar.')
            const price = Number(ex.price)
            if (Number.isNaN(price)) throw new Error('Usá números válidos para el precio de cada extra.')
            return { ...ex, name: ex.name.trim(), price }
          })
          await sbUpsertMenuItem(r.id, {
            ...item,
            extras,
            category: resolveMenuCategory(item.category, categories),
          })
        }
      }
    })()
      .then(async () => {
        const mine = await fetchRestaurantsForCurrentUser()
        setRestaurants(mine)
        setSelectedId((prev) => prev || mine[0]?.id || '')
        setDraftRestaurantIds([])
        setNotice('Cambios guardados en Supabase.')
      })
      .catch((e) => setNotice(`No se pudo guardar: ${formatError(e)}`))
      .finally(() => setBusy(false))
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-3xl font-bold text-white">Panel de restaurantes</div>
          <div className="mt-1 text-base text-white/60">Gestioná tu menú y configuración</div>
        </div>
        <Link className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white/80 backdrop-blur-sm transition hover:border-white/20 hover:bg-white/10" to="/">
          Volver
        </Link>
      </div>

      {/* Session Card */}
      <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/5 to-transparent p-6 backdrop-blur-sm">
        {!supabaseAvailable ? (
          <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-4">
            <div className="flex items-start gap-3">
              <span className="text-2xl">⚠️</span>
              <div>
                <div className="font-semibold text-amber-400">Supabase no configurado</div>
                <div className="mt-1 text-sm text-amber-400/70">Completá las variables en tu .env y reiniciá el servidor.</div>
              </div>
            </div>
          </div>
        ) : userLoading ? (
          <div className="flex items-center gap-3">
            <span className="block h-5 w-5 animate-spin rounded-full border-2 border-white/10 border-t-emerald-400" />
            <span className="text-sm text-white/60">Cargando sesión...</span>
          </div>
        ) : !user ? (
          <div className="rounded-xl border border-white/20 bg-white/5 p-4 text-center">
            <div className="text-white">Necesitás iniciar sesión</div>
            <div className="mt-1 text-sm text-white/50">Volvé a la pantalla principal para ingresar.</div>
          </div>
        ) : !canManageRestaurants ? (
          <div className="rounded-xl border border-rose-500/50 bg-rose-500/10 p-4">
            <div className="text-rose-400">Sin acceso</div>
            <div className="mt-1 text-sm text-rose-400/70">Tu rol ({user.role ?? 'sin rol'}) no puede gestionar restaurantes.</div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-500">
                <span className="text-lg">👤</span>
              </div>
              <div>
                <div className="text-sm font-medium text-white">{user.email}</div>
                <div className="mt-0.5 inline-flex items-center gap-2 rounded-full border border-emerald-500/50 bg-emerald-500/20 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-emerald-400">
                  {user.role}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-sm font-medium text-white/80 transition hover:border-white/40 hover:bg-white/10"
              onClick={() => {
                setBusy(true)
                logout()
                  .then(() => {
                    setRestaurants([])
                    setSelectedId('')
                    setNotice('Sesión cerrada.')
                  })
                  .catch((e) => setNotice(`No se pudo cerrar sesión: ${formatError(e)}`))
                  .finally(() => setBusy(false))
              }}
            >
              Cerrar sesión
            </button>
          </div>
        )}
      </div>

      {/* Notice Banner */}
      {notice ? (
        <div className="rounded-2xl border border-emerald-500/50 bg-emerald-500/10 p-4 backdrop-blur-sm">
          <div className="flex items-start gap-3">
            <span className="text-xl">✓</span>
            <div className="flex-1 text-sm text-emerald-400">{notice}</div>
          </div>
        </div>
      ) : null}

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-6 py-3 font-semibold text-white shadow-[0_10px_40px_rgba(16,185,129,0.3)] transition hover:shadow-[0_14px_50px_rgba(16,185,129,0.4)] disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={save}
          disabled={!supabaseAvailable || !user || !canManageRestaurants || busy}
        >
          {busy ? '⏳ Guardando...' : '💾 Guardar cambios'}
        </button>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3 font-medium text-white/80 backdrop-blur-sm transition hover:border-white/40 hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={addRestaurant}
          disabled={!supabaseAvailable || !user || !canManageRestaurants || busy || reachedRestaurantLimit}
        >
          + Nuevo restaurante
        </button>
      </div>

      {/* Restaurant Selector */}
      <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/5 to-transparent p-6 backdrop-blur-sm">
        <label className="text-sm font-semibold text-white" htmlFor="restaurant">
          Restaurante activo
        </label>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <select
            id="restaurant"
            className="flex-1 min-w-[250px] rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-sm text-white backdrop-blur-sm transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            <option value="" disabled>
              Seleccioná un restaurante
            </option>
            {restaurants.map((r) => (
              <option key={r.id} value={r.id} className="bg-[#0f1419] text-white">
                {r.name || 'Sin nombre'} ({r.id.slice(0, 8)})
              </option>
            ))}
          </select>

          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/50 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-400 transition hover:bg-rose-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={deleteSelectedRestaurant}
            disabled={!selected}
          >
            🗑️ Eliminar
          </button>
        </div>
      </div>

      {/* Orders */}
      {selected ? (
        <section className="space-y-3 rounded-2xl border border-white/10 bg-gradient-to-b from-white/5 to-transparent p-6 backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xl">🧾</span>
              <div>
                <div className="text-lg font-bold text-white">Pedidos</div>
                <div className="text-sm text-white/60">Aprobá o rechazá los pedidos entrantes.</div>
              </div>
            </div>
          </div>

          {restaurantOrders.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-white/60">
              No hay pedidos para este restaurante.
            </div>
          ) : (
            <div className="space-y-3">
              {restaurantOrders.map((o) => (
                <div key={o.id} className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-white">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold">{o.customerName}</div>
                      <div className="text-white/60">{o.customerAddress}</div>
                      <div className="text-white/50 text-xs">Método de pago: {o.paymentMethod === 'transferencia' ? 'Transferencia' : 'Efectivo'}</div>
                      {o.generalNote ? <div className="text-white/60 text-xs mt-1">Nota: {o.generalNote}</div> : null}
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-emerald-400">${o.total}</div>
                      <div className={`mt-1 inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold ${
                        o.status === 'pendiente'
                          ? 'bg-amber-500/20 text-amber-300'
                          : o.status === 'aceptado'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                      }`}>
                        {o.status}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {o.items.map((it) => (
                      <span key={`${o.id}-${it.itemId}`} className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs text-white/80">
                        {it.quantity} x {it.name}
                      </span>
                    ))}
                  </div>

                  {o.status === 'pendiente' ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => handleOrderDecision(o.id, 'aceptado')}
                      >
                        Aceptar
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost border border-white/20 text-white/80"
                        onClick={() => handleOrderDecision(o.id, 'rechazado')}
                      >
                        Rechazar
                      </button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {selected ? (
        <div className="space-y-6">
          {/* Restaurant Data Section */}
          <section className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/5 to-transparent p-6 lg:p-8 backdrop-blur-sm">
            <div className="flex items-center gap-3 mb-6">
              <span className="text-2xl">🏪</span>
              <div className="text-lg font-bold text-white">Datos del restaurante</div>
            </div>

            <div className="grid gap-5">
              <label className="block">
                <span className="text-sm font-medium text-white/70">Nombre del restaurante</span>
                <input
                  className="mt-2 w-full rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-white placeholder-white/40 backdrop-blur-sm transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20"
                  value={selected.name}
                  onChange={(e) => updateRestaurant({ name: e.target.value })}
                  placeholder="Ej: La Parrilla de Don José"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-white/70">Teléfono (WhatsApp)</span>
                <div className="mt-2 flex overflow-hidden rounded-xl border border-white/20 bg-white/5 backdrop-blur-sm">
                  <div className="flex items-center bg-white/10 px-4 text-sm font-semibold text-white">+549</div>
                  <input
                    className="w-full border-0 bg-transparent px-4 py-3 text-white placeholder-white/40 focus:ring-0"
                    value={selected.phone.startsWith('+549') ? selected.phone.slice(4) : selected.phone}
                    onChange={(e) => {
                      updateRestaurant({ phone: `+549${e.target.value}` })
                    }}
                    placeholder="11 2345-6789"
                    inputMode="tel"
                  />
                </div>
              </label>

              <label className="block">
                <span className="text-sm font-medium text-white/70">Dirección</span>
                <input
                  className="mt-2 w-full rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-white placeholder-white/40 backdrop-blur-sm transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20"
                  value={selected.address}
                  onChange={(e) => updateRestaurant({ address: e.target.value })}
                  placeholder="Av. San Martín 1234"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-white/70">Horarios de atención</span>
                <div className="mt-3 space-y-3">
                  {hoursSlots.map((slot, index) => (
                    <div key={`hours-${slot.from}-${slot.to}-${index}`} className="flex items-center gap-3">
                      <input
                        type="time"
                        className="rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-white backdrop-blur-sm transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20"
                        value={slot.from}
                        onChange={(e) => changeHoursSlot(index, 'from', e.target.value)}
                      />
                      <span className="text-sm font-medium text-white/50">a</span>
                      <input
                        type="time"
                        className="rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-white backdrop-blur-sm transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20"
                        value={slot.to}
                        onChange={(e) => changeHoursSlot(index, 'to', e.target.value)}
                      />
                      {hoursSlots.length > 1 ? (
                        <button
                          type="button"
                          className="rounded-xl border border-rose-500/50 bg-rose-500/10 px-3 py-2 text-sm text-rose-400 transition hover:bg-rose-500/20"
                          onClick={() => removeHoursSlot(index)}
                          aria-label="Eliminar franja horaria"
                        >
                          ✕
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    className="rounded-xl border border-white/20 bg-white/5 px-4 py-2 text-sm font-medium text-white/80 transition hover:bg-white/10 disabled:opacity-50"
                    onClick={addHoursSlot}
                    disabled={hoursSlots.length >= 3}
                  >
                    + Agregar turno
                  </button>
                  <span className="text-xs text-white/40">Guardado como: {formatHoursSlots(hoursSlots)}</span>
                </div>
              </label>

              <div className="grid gap-5 md:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-medium text-white/70">Costo de envío ($)</span>
                  <input
                    className="mt-2 w-full rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-white placeholder-white/40 backdrop-blur-sm transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20"
                    type="number"
                    min="0"
                    value={selected.deliveryCost ?? ''}
                    onChange={e => updateRestaurant({ deliveryCost: Number(e.target.value) })}
                    placeholder="Ej: 500"
                  />
                </label>

                <label className="block">
                  <span className="text-sm font-medium text-white/70">Tiempo de entrega (min)</span>
                  <div className="flex gap-2 mt-2 items-center">
                    <input
                      className="w-24 rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-white placeholder-white/40 backdrop-blur-sm transition focus:border-emerald-500/50"
                      type="number"
                      min="1"
                      max="180"
                      value={selected.estimatedTime?.split('-')[0]?.replace(/\D/g, '') || ''}
                      onChange={e => {
                        const min = e.target.value.replace(/\D/g, '')
                        const max = selected.estimatedTime?.split('-')[1]?.replace(/\D/g, '') || ''
                        updateRestaurant({ estimatedTime: min && max ? `${min}-${max}` : min ? `${min}-${min}` : '' })
                      }}
                      placeholder="Min"
                    />
                    <span className="text-white/50">-</span>
                    <input
                      className="w-24 rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-white placeholder-white/40 backdrop-blur-sm transition focus:border-emerald-500/50"
                      type="number"
                      min="1"
                      max="180"
                      value={selected.estimatedTime?.split('-')[1]?.replace(/\D/g, '') || ''}
                      onChange={e => {
                        const min = selected.estimatedTime?.split('-')[0]?.replace(/\D/g, '') || ''
                        const max = e.target.value.replace(/\D/g, '')
                        updateRestaurant({ estimatedTime: min && max ? `${min}-${max}` : max ? `${max}-${max}` : '' })
                      }}
                      placeholder="Max"
                    />
                  </div>
                </label>
              </div>

              <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4">
                <input
                  type="checkbox"
                  className="h-5 w-5 rounded border-white/20 bg-white/10 text-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  checked={!!selected.onlyTakeaway}
                  onChange={e => updateRestaurant({ onlyTakeaway: e.target.checked })}
                />
                <span className="text-sm font-medium text-white">Solo disponible para retiros (sin delivery)</span>
              </label>

              <label className="block">
                <span className="text-sm font-medium text-white/70">Categorías (separadas por coma)</span>
                <input
                  className="mt-2 w-full rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-white placeholder-white/40 backdrop-blur-sm transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20"
                  value={categoriesDraftByRestaurantId[selected.id] ?? selected.categories.join(', ')}
                  onChange={(e) => {
                    const nextText = e.target.value
                    setCategoriesDraftByRestaurantId((prev) => ({ ...prev, [selected.id]: nextText }))
                    updateRestaurant({ categories: parseCategoriesText(nextText) })
                  }}
                  onBlur={(e) => updateRestaurant({ categories: parseCategoriesText(e.target.value) })}
                  placeholder="Pizzas, Hamburguesas, Ensaladas"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-white/70">Imagen de portada</span>
                <input
                  className="mt-2 w-full rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-white placeholder-white/40 backdrop-blur-sm transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20"
                  value={selected.image || ''}
                  onChange={(e) => updateRestaurant({ image: e.target.value })}
                  placeholder="/assets/restaurants/cover.jpg"
                />
                <div className="mt-3 flex flex-wrap gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:shadow-lg">
                    📤 Subir imagen
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        if (!selected || isDraftSelected) {
                          setNotice('Primero guardá el restaurante con "Guardar cambios" antes de subir imágenes.')
                          e.target.value = ''
                          return
                        }
                        const file = e.target.files?.[0]
                        if (file) startUploadCover(file)
                      }}
                    />
                  </label>
                  {selected.image ? (
                    <button
                      type="button"
                      className="rounded-full border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-medium text-white/80 transition hover:bg-white/10"
                      onClick={() => updateRestaurant({ image: '' })}
                    >
                      ✕ Eliminar
                    </button>
                  ) : null}
                </div>
              </label>
            </div>
          </section>

          {/* Menu Section */}
          <section className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/5 to-transparent p-6 lg:p-8 backdrop-blur-sm">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🍽️</span>
                <div>
                  <div className="text-lg font-bold text-white">Menú</div>
                  <div className="text-sm text-white/50">{selected.menu.length} platos en la carta</div>
                </div>
              </div>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:shadow-xl"
                onClick={addMenuItem}
              >
                + Agregar plato
              </button>
            </div>

            {selected.menu.length === 0 ? (
              <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-8 text-center">
                <span className="text-4xl">📋</span>
                <div className="mt-3 font-semibold text-white">Sin platos todavía</div>
                <div className="mt-2 text-sm text-white/50">Agregá el primer plato para que aparezca en el catálogo.</div>
              </div>
            ) : (
              <div className="mt-6 grid gap-4">
                {selected.menu.map((m) => (
                  <div key={m.id} className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm transition hover:border-white/20">
                    <div className="flex items-start gap-4">
                      <img
                        src={m.image || '/assets/menu/placeholder.svg'}
                        alt={m.name}
                        className="h-20 w-20 rounded-xl object-cover ring-2 ring-white/10"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-3">
                          <div className="truncate text-base font-semibold text-white">{m.name || 'Sin nombre'}</div>
                          <button
                            type="button"
                            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/50 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-400 transition hover:bg-rose-500/20"
                            onClick={() => deleteMenuItem(m.id)}
                          >
                            🗑️ Eliminar
                          </button>
                        </div>

                        <div className="mt-4 grid gap-4">
                          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <label className="block">
                              <span className="text-sm font-medium text-white/70">Nombre del plato</span>
                              <input
                                className="mt-2 w-full rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm text-white placeholder-white/40 backdrop-blur-sm transition focus:border-emerald-500/50"
                                value={m.name}
                                onChange={(e) => updateMenuItem(m.id, { name: e.target.value })}
                                placeholder="Ej: Pizza Napolitana"
                              />
                            </label>
                            <label className="block">
                              <span className="text-sm font-medium text-white/70">Precio ($)</span>
                              <input
                                className="mt-2 w-full rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm text-white placeholder-white/40 backdrop-blur-sm transition focus:border-emerald-500/50"
                                type="number"
                                value={m.price}
                                onChange={(e) => updateMenuItem(m.id, { price: Number(e.target.value) })}
                              />
                            </label>
                          </div>

                          <label className="block">
                            <span className="text-sm font-medium text-white/70">Descripción</span>
                            <input
                              className="mt-2 w-full rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm text-white placeholder-white/40 backdrop-blur-sm transition focus:border-emerald-500/50"
                              value={m.description}
                              onChange={(e) => updateMenuItem(m.id, { description: e.target.value })}
                              placeholder="Describe los ingredientes o características"
                            />
                          </label>

                          <div>
                            <span className="text-sm font-medium text-white/70">Extras opcionales</span>
                            <div className="mt-3 space-y-2">
                              {(m.extras ?? []).map((ex) => (
                                <div
                                  key={ex.id}
                                  className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-3"
                                >
                                  <input
                                    className="flex-1 min-w-[180px] rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-sm text-white placeholder-white/40 transition focus:border-emerald-500/50"
                                    value={ex.name}
                                    onChange={(e) => updateMenuItemExtra(m.id, ex.id, { name: e.target.value })}
                                    placeholder="Nombre del extra"
                                  />
                                  <input
                                    className="w-28 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-sm text-white placeholder-white/40 transition focus:border-emerald-500/50"
                                    type="number"
                                    value={ex.price}
                                    onChange={(e) => updateMenuItemExtra(m.id, ex.id, { price: Number(e.target.value) })}
                                    placeholder="Precio"
                                  />
                                  <button
                                    type="button"
                                    className="rounded-lg border border-rose-500/50 bg-rose-500/10 px-3 py-2 text-sm text-rose-400 transition hover:bg-rose-500/20"
                                    onClick={() => removeExtraFromMenuItem(m.id, ex.id)}
                                  >
                                    ✕
                                  </button>
                                </div>
                              ))}
                              <button
                                type="button"
                                className="rounded-lg border border-white/20 bg-white/5 px-4 py-2 text-sm font-medium text-white/80 transition hover:bg-white/10"
                                onClick={() => addExtraToMenuItem(m.id)}
                              >
                                + Agregar extra
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <label className="block">
                              <span className="text-sm font-medium text-white/70">Categoría</span>
                              <select
                                className="mt-2 w-full rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm text-white backdrop-blur-sm transition focus:border-emerald-500/50"
                                value={resolveMenuCategory(m.category, selected.categories)}
                                onChange={(e) => handleMenuCategoryChange(m.id, e.target.value)}
                              >
                                <option value="Otros" className="bg-[#0f1419]">Otros</option>
                                {categoryOptions.map((c) => (
                                  <option key={c} value={c} className="bg-[#0f1419]">
                                    {c}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4">
                              <input
                                type="checkbox"
                                className="h-5 w-5 rounded border-white/20 bg-white/10 text-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                                checked={m.available}
                                onChange={(e) => updateMenuItem(m.id, { available: e.target.checked })}
                              />
                              <span className="text-sm font-medium text-white">Disponible</span>
                            </label>
                          </div>

                          <label className="block">
                            <span className="text-sm font-medium text-white/70">Imagen del plato</span>
                            <input
                              className="mt-2 w-full rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm text-white placeholder-white/40 backdrop-blur-sm transition focus:border-emerald-500/50"
                              value={m.image || ''}
                              onChange={(e) => updateMenuItem(m.id, { image: e.target.value })}
                              placeholder="/assets/menu/item.jpg"
                            />
                            <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-sm font-medium text-white/80 transition hover:bg-white/10">
                              📤 Subir imagen
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  if (!selected || isDraftSelected) {
                                    setNotice('Primero guardá el restaurante con "Guardar cambios" antes de subir imágenes de los platos.')
                                    e.target.value = ''
                                    return
                                  }
                                  const file = e.target.files?.[0]
                                  if (file) startUploadMenuItemImage(m.id, file)
                                }}
                              />
                            </label>
                            <div className="mt-2 text-xs text-white/40">
                              Tip: Usá imágenes livianas (menos de 500KB) para mejor rendimiento.
                            </div>
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-8 text-center backdrop-blur-sm">
          <span className="text-4xl">🏪</span>
          <div className="mt-3 font-semibold text-white">Seleccioná un restaurante</div>
          <div className="mt-2 text-sm text-white/50">Elegí uno de la lista o creá uno nuevo para empezar.</div>
        </div>
      )}
    </div>
  )
}
