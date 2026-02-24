import { useEffect, useState, useMemo } from 'react'
import { useOutletContext } from 'react-router-dom'
import RestaurantCard from '../components/RestaurantCard'
import { getRestaurants } from '../services/api'
import type { Restaurant } from '../types/domain'
import { IconInfo } from '../components/Icons'

export default function AllRestaurantsPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState('')
  const { query, setQuery } = useOutletContext<{ query: string, setQuery: (q: string) => void }>()

  useEffect(() => {
    let alive = true
    setLoading(true)
    getRestaurants().then((data) => {
      if (!alive) return
      setRestaurants(data)
      setLoading(false)
    })
    return () => {
      alive = false
    }
  }, [])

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

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <span className="block h-12 w-12 animate-spin rounded-full border-[3px] border-white/10 border-t-emerald-400" aria-label="Cargando" />
      </div>
    )
  }

  return (
    <div className="space-y-6 lg:grid lg:grid-cols-[320px,1fr] lg:gap-8 lg:space-y-0 xl:grid-cols-[360px,1fr]">
      <div className="space-y-4">
        <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/5 to-transparent p-6 backdrop-blur-sm lg:sticky lg:top-24">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-base font-semibold text-white">Explorá el catálogo</div>
              <div className="mt-1 text-sm text-white/50">Buscá por restaurante, categoría o plato</div>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2">
            <IconInfo className="h-4 w-4 text-emerald-400" />
            <span className="text-sm text-emerald-400">{filtered.length} restaurantes</span>
          </div>
          <div className="mt-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-white/40">Categorías</div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                  !category
                    ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-400'
                    : 'border-white/10 bg-white/5 text-white/60 hover:border-white/20 hover:text-white'
                }`}
                onClick={() => setCategory('')}
              >
                Todas
              </button>
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                    category === c
                      ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-400'
                      : 'border-white/10 bg-white/5 text-white/60 hover:border-white/20 hover:text-white'
                  }`}
                  onClick={() => setCategory(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="space-y-6">
        <div className="text-2xl font-bold text-white">Todos los restaurantes</div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((r) => (
            <RestaurantCard key={r.id} restaurant={r} />
          ))}
        </div>
      </div>
    </div>
  )
}
