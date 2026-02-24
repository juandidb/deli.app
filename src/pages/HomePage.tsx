/* Home — Premium delivery experience inspired by world's best platforms */

import { useEffect, useMemo, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'

import RestaurantList from '../components/RestaurantList'
import {
  IconMotorbike,
  IconMapPin,
  IconStar,
  IconZap,
  IconShield,
  IconGift,
  IconPercent,
  IconFlame,
  IconTimer,
  IconBadgeCheck,
  IconTrending,
  IconStore,
  IconUtensils,
  IconPlay,
} from '../components/Icons'
import { quickCategories } from '../data/quickCategories'
import { useUI } from '../context/UIContext'
import { useUser } from '../context/UserContext'
import { getRestaurants } from '../services/api'
import type { Restaurant } from '../types/domain'

function Spinner() {
  return (
    <div className="relative">
      <span className="block h-12 w-12 animate-spin rounded-full border-[3px] border-white/10 border-t-emerald-400" />
      <span className="absolute inset-0 flex items-center justify-center">
        <IconMotorbike size={18} className="text-emerald-400" />
      </span>
    </div>
  )
}

export default function HomePage() {
  const { filtersOpen, setFiltersOpen } = useUI()
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryToken, setRetryToken] = useState(0)
  const { user, loading: userLoading } = useUser()
  const isAuthenticated = Boolean(user)
  const { query } = useOutletContext<{ query: string; setQuery: (q: string) => void }>()
  const [category, setCategory] = useState<string>('')

  useEffect(() => {
    let alive = true

    if (userLoading) {
      return () => {
        alive = false
      }
    }

    if (!isAuthenticated) {
      setRestaurants([])
      setLoading(false)
      return () => {
        alive = false
      }
    }

    setLoading(true)
    setError(null)
    getRestaurants()
      .then((data) => {
        if (!alive) return
        setRestaurants(data)
        setLoading(false)
        setError(null)
      })
      .catch((e) => {
        if (!alive) return
        setRestaurants([])
        setLoading(false)
        setError(e instanceof Error ? e.message : 'No se pudo cargar el catálogo')
      })

    return () => {
      alive = false
    }
  }, [isAuthenticated, userLoading, retryToken])

  const categories = useMemo(() => {
    const set = new Set<string>()
    restaurants.forEach((r) => r.categories.forEach((c) => set.add(c)))
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [restaurants])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return restaurants.filter((r) => {
      const matchesCategory = !category || r.categories.includes(category)
      const matchesQuery =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.categories.some((c) => c.toLowerCase().includes(q)) ||
        r.menu.some((m) => m.name.toLowerCase().includes(q))
      return matchesCategory && matchesQuery
    })
  }, [category, query, restaurants])

  const top10 = [
    { name: 'Brooklyn', img: '/10maselegidos/brooklyn.jpeg' },
    { name: 'Food Mitre', img: '/10maselegidos/foodmitre1.jpg' },
    { name: 'Pampita', img: '/10maselegidos/pampita.jpg' },
    { name: 'Toro Burger', img: '/10maselegidos/toroburger.png' },
    { name: 'Potetti', img: '/10maselegidos/pottetti.jpg' },
    { name: 'Real City', img: '/10maselegidos/realcity.jpeg' },
    { name: 'Saborearte', img: '/10maselegidos/saborearte.jpg' },
    { name: 'Manolo', img: '/10maselegidos/manolo.jpg' },
    { name: 'San Marcos', img: '/10maselegidos/sanmarcos.png' },
    { name: 'Torremolinos', img: '/10maselegidos/310063490_573214684611753_2636550487080421926_n.jpg' },
  ]

  /* ---------- Loading ---------- */
  if (userLoading || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-5 rounded-3xl border border-white/10 bg-gradient-to-b from-white/5 to-transparent p-12 backdrop-blur-xl">
          <Spinner />
          <div className="text-center">
            <p className="text-base font-semibold text-white">Preparando tu experiencia…</p>
            <p className="mt-1 text-sm text-white/40">Cargando los mejores restaurantes</p>
          </div>
        </div>
      </div>
    )
  }

  /* ---------- Not authenticated ---------- */
  if (!isAuthenticated) {
    return (
      <div className="space-y-16">
        {/* Hero for unauthenticated */}
        <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-[#0f1419] via-[#0a0a0f] to-[#0d1117]">
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200')] bg-cover bg-center opacity-20" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0f] via-[#0a0a0f]/90 to-transparent" />
          <div className="absolute -right-40 -top-40 h-96 w-96 rounded-full bg-emerald-500/20 blur-[100px]" />
          <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-teal-500/20 blur-[100px]" />
          
          <div className="relative z-10 px-8 py-16 lg:px-16 lg:py-24">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 backdrop-blur-sm">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">Disponible ahora en 9 de Julio</span>
              </div>
              
              <h1 className="mt-8 text-4xl font-bold leading-[1.1] tracking-tight text-white lg:text-6xl">
                Tus platos favoritos,
                <br />
                <span className="bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 bg-clip-text text-transparent">
                  en tu puerta
                </span>
              </h1>
              
              <p className="mt-6 max-w-lg text-lg text-white/60">
                Una nueva forma de pedir comida llegó a la ciudad. Pedís fácil, recibís en minutos.
              </p>
              
              <div className="mt-10 flex flex-wrap items-center gap-4">
                <Link
                  to="/ingreso"
                  className="group relative inline-flex items-center gap-3 overflow-hidden rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-8 py-4 text-base font-semibold text-white shadow-[0_20px_50px_rgba(16,185,129,0.4)] transition-all hover:shadow-[0_25px_60px_rgba(16,185,129,0.5)]"
                >
                  <span className="relative z-10">Empezar ahora</span>
                  <IconPlay size={18} className="relative z-10" />
                  <div className="absolute inset-0 bg-gradient-to-r from-teal-500 to-emerald-500 opacity-0 transition-opacity group-hover:opacity-100" />
                </Link>
                <Link
                  to="/registrar-restaurante"
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-4 text-sm font-medium text-white/80 backdrop-blur-sm transition hover:border-white/40 hover:bg-white/10"
                >
                  <IconStore size={18} />
                  Registrá tu local
                </Link>
              </div>
              
              {/* Stats */}
              <div className="mt-12 flex flex-wrap gap-8 border-t border-white/10 pt-8">
                <div>
                  <p className="text-3xl font-bold text-white">50+</p>
                  <p className="text-sm text-white/40">Restaurantes</p>
                </div>
                <div>
                  <p className="text-3xl font-bold text-white">30 min</p>
                  <p className="text-sm text-white/40">Entrega promedio</p>
                </div>
                <div>
                  <p className="text-3xl font-bold text-white">4.9</p>
                  <p className="flex items-center gap-1 text-sm text-white/40">
                    <IconStar size={12} className="fill-amber-400 text-amber-400" />
                    Calificación
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: IconZap, title: 'Súper rápido', desc: 'Entrega en 30 minutos o menos', color: 'text-amber-400' },
            { icon: IconShield, title: '100% Seguro', desc: 'Pagos protegidos y garantizados', color: 'text-blue-400' },
            { icon: IconBadgeCheck, title: 'Calidad premium', desc: 'Restaurantes verificados', color: 'text-emerald-400' },
            { icon: IconGift, title: 'Beneficios', desc: 'Descuentos y promociones exclusivas', color: 'text-pink-400' },
          ].map((f, i) => (
            <div
              key={i}
              className="group rounded-2xl border border-white/10 bg-gradient-to-b from-white/5 to-transparent p-6 backdrop-blur-sm transition hover:border-white/20 hover:bg-white/5"
            >
              <div className={`inline-flex rounded-xl bg-white/5 p-3 ${f.color}`}>
                <f.icon size={24} />
              </div>
              <h3 className="mt-4 font-semibold text-white">{f.title}</h3>
              <p className="mt-1 text-sm text-white/50">{f.desc}</p>
            </div>
          ))}
        </section>
      </div>
    )
  }

  /* ---------- Main content (authenticated) ---------- */
  return (
    <div className="space-y-12">
      {error ? (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          No pudimos cargar el catálogo: {error}.{' '}
          <button
            type="button"
            className="underline"
            onClick={() => {
              setCategory('')
              setRetryToken((t) => t + 1)
            }}
          >
            Reintentar
          </button>
        </div>
      ) : null}
      {/* Hero Banner with Promo */}
      <section className="relative overflow-hidden rounded-[2rem] border border-white/10">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-600/20 via-teal-600/10 to-cyan-600/20" />
        <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-emerald-500/30 blur-[80px]" />
        <div className="absolute -bottom-20 -left-20 h-80 w-80 rounded-full bg-teal-500/30 blur-[80px]" />
        
        <div className="relative z-10 flex flex-col gap-6 p-8 lg:flex-row lg:items-center lg:justify-between lg:p-10">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 backdrop-blur-sm">
              <IconPercent size={14} className="text-emerald-400" />
              <span className="text-xs font-semibold text-white">PROMO EXCLUSIVA</span>
            </div>
            <h2 className="mt-4 text-2xl font-bold text-white lg:text-3xl">
              Primer pedido con <span className="text-emerald-400">20% OFF</span>
            </h2>
            <p className="mt-2 text-white/60">Usá el código BIENVENIDO en tu primera compra</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-dashed border-white/30 bg-white/5 px-6 py-4 backdrop-blur-sm">
              <p className="text-xs text-white/50">Código</p>
              <p className="mt-1 font-mono text-xl font-bold tracking-wider text-white">BIENVENIDO</p>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Categories */}
      <section>
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">¿Qué querés comer?</h2>
        </div>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {quickCategories.map((cat, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setCategory(cat.label)}
              className={`group flex flex-col items-center gap-3 rounded-2xl border p-4 transition-all ${
                category === cat.label
                  ? 'border-emerald-500/50 bg-emerald-500/10'
                  : 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10'
              }`}
            >
              <div className={`rounded-xl bg-gradient-to-br ${cat.color} p-3 shadow-lg`}>
                <cat.icon size={24} className="text-white" />
              </div>
              <span className={`text-xs font-medium ${category === cat.label ? 'text-emerald-400' : 'text-white/70'}`}>
                {cat.label}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Top 10 - Stories style */}
      <section>
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 p-2">
              <IconFlame size={20} className="text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Los más populares</h2>
              <p className="text-sm text-white/40">Basado en pedidos de esta semana</p>
            </div>
          </div>
          <Link to="/all-restaurants" className="text-sm font-medium text-emerald-400 hover:text-emerald-300">
            Ver todos →
          </Link>
        </div>
        <div className="flex gap-4 overflow-x-auto pb-2 hide-scrollbar">
          {top10.map((r, i) => (
            <div key={i} className="group flex min-w-[110px] flex-shrink-0 flex-col items-center">
              <div className="relative">
                {/* Gradient ring */}
                <div className={`absolute -inset-1 rounded-full bg-gradient-to-br ${i < 3 ? 'from-amber-400 via-orange-500 to-red-500' : 'from-white/20 to-white/5'} opacity-80`} />
                <div className="relative h-20 w-20 overflow-hidden rounded-full border-[3px] border-[#0a0a0f]">
                  <img 
                    src={r.img} 
                    alt={r.name} 
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110" 
                    loading="lazy" 
                  />
                </div>
                {i < 3 && (
                  <div className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-[10px] font-bold text-white shadow-lg">
                    {i + 1}
                  </div>
                )}
              </div>
              <span className="mt-3 max-w-[6rem] truncate text-center text-xs font-medium text-white/80">{r.name}</span>
              {i < 3 && (
                <span className="mt-1 text-[10px] text-amber-400">🔥 Top {i + 1}</span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="rounded-[2rem] border border-white/10 bg-gradient-to-b from-white/5 to-transparent p-8 lg:p-10">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold text-white">¿Cómo funciona?</h2>
          <p className="mt-2 text-white/50">Pedí en 3 simples pasos</p>
        </div>
        <div className="grid gap-8 sm:grid-cols-3">
          {[
            { step: '01', title: 'Elegí', desc: 'Explorá los restaurantes y elegí tus platos favoritos', icon: IconUtensils },
            { step: '02', title: 'Pedí', desc: 'Agregá al carrito y confirmá tu pedido en segundos', icon: IconTimer },
            { step: '03', title: 'Disfrutá', desc: 'Recibí tu comida caliente en la puerta de tu casa', icon: IconMotorbike },
          ].map((item, i) => (
            <div key={i} className="relative text-center">
              {i < 2 && (
                <div className="absolute left-[60%] top-8 hidden h-px w-[80%] bg-gradient-to-r from-white/20 to-transparent sm:block" />
              )}
              <div className="relative mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 shadow-[0_10px_40px_rgba(16,185,129,0.3)]">
                <item.icon size={28} className="text-white" />
                <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs font-bold text-slate-900">
                  {item.step}
                </span>
              </div>
              <h3 className="text-lg font-semibold text-white">{item.title}</h3>
              <p className="mt-2 text-sm text-white/50">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Restaurant Grid with filters */}
      <section>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 p-2">
              <IconStore size={20} className="text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Restaurantes</h2>
              <p className="text-sm text-white/40">{filtered.length} disponibles</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {category && (
              <button
                type="button"
                onClick={() => setCategory('')}
                className="inline-flex items-center gap-1 rounded-full border border-emerald-500/50 bg-emerald-500/20 px-3 py-1.5 text-xs font-medium text-emerald-400"
              >
                {category}
                <span className="ml-1 text-white/50">×</span>
              </button>
            )}
          </div>
        </div>

        {/* Category pills - horizontal scroll */}
        <div className="mb-6 flex gap-2 overflow-x-auto pb-2 hide-scrollbar">
          <button
            type="button"
            onClick={() => setCategory('')}
            className={`flex-shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition ${
              !category
                ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-400'
                : 'border-white/10 bg-white/5 text-white/60 hover:border-white/20 hover:text-white'
            }`}
          >
            Todas
          </button>
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`flex-shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition ${
                category === c
                  ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-400'
                  : 'border-white/10 bg-white/5 text-white/60 hover:border-white/20 hover:text-white'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <RestaurantList restaurants={filtered} />
      </section>

      {/* CTA Banner */}
      <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-r from-emerald-600/20 to-teal-600/20 p-8 lg:p-12">
        <div className="absolute -right-20 top-1/2 h-60 w-60 -translate-y-1/2 rounded-full bg-emerald-500/30 blur-[60px]" />
        <div className="relative z-10 flex flex-col items-center gap-6 text-center lg:flex-row lg:justify-between lg:text-left">
          <div>
            <h2 className="text-2xl font-bold text-white lg:text-3xl">¿Tenés un restaurante?</h2>
            <p className="mt-2 max-w-md text-white/60">Sumate a deli.app y llegá a miles de clientes en 9 de Julio</p>
          </div>
          <Link
            to="/registrar-restaurante"
            className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-900 shadow-[0_10px_40px_rgba(255,255,255,0.2)] transition hover:shadow-[0_15px_50px_rgba(255,255,255,0.3)]"
          >
            <IconStore size={18} />
            Registrá tu local
          </Link>
        </div>
      </section>

      {/* Mobile filters drawer */}
      {filtersOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setFiltersOpen(false)}
            aria-label="Cerrar filtros"
          />
          <section className="absolute bottom-0 left-0 right-0 mx-auto w-full max-w-md rounded-t-3xl border-t border-white/10 bg-[#0a0a0f]/98 p-5 backdrop-blur-xl">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/20" />
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-white">Filtros</p>
              <button type="button" className="text-xs font-medium text-white/50 hover:text-white" onClick={() => setFiltersOpen(false)}>
                Cerrar
              </button>
            </div>
            <div className="mt-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-white/40">Categoría</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => { setCategory(''); setFiltersOpen(false) }}
                  className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                    !category
                      ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-400'
                      : 'border-white/10 bg-white/5 text-white/60'
                  }`}
                >
                  Todas
                </button>
                {categories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => { setCategory(c); setFiltersOpen(false) }}
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                      category === c
                        ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-400'
                        : 'border-white/10 bg-white/5 text-white/60'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
