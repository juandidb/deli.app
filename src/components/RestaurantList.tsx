/* Listado de restaurantes — premium dark theme */

import type { Restaurant } from '../types/domain'
import RestaurantCard from './RestaurantCard'
import { IconArrowLeft, IconArrowRight } from './Icons'
import { useRef } from 'react'
import { Link } from 'react-router-dom'

export default function RestaurantList({ restaurants }: { restaurants: Restaurant[] }) {
  const scrollRef = useRef<HTMLDivElement>(null)

  const scroll = (dir: 'left' | 'right') => {
    const node = scrollRef.current
    if (!node) return
    const cardWidth = 280 + 20
    node.scrollBy({ left: dir === 'left' ? -cardWidth * 2 : cardWidth * 2, behavior: 'smooth' })
  }

  if (restaurants.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#0f1419]/60 p-6 text-center backdrop-blur">
        <p className="text-sm font-semibold text-white">Sin resultados</p>
        <p className="mt-1 text-xs text-white/50">Probá con otra búsqueda o categoría.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="relative">
        {/* Left arrow */}
        <button
          className="absolute -left-4 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-[#0a0a0f]/90 text-white/70 shadow-lg backdrop-blur transition hover:border-white/25 hover:text-white disabled:opacity-30 md:flex"
          onClick={() => scroll('left')}
          aria-label="Ver anteriores"
          disabled={restaurants.length <= 4}
        >
          <IconArrowLeft size={20} />
        </button>

        {/* Cards */}
        <div
          ref={scrollRef}
          className="flex gap-5 overflow-x-auto pb-2 hide-scrollbar md:overflow-x-hidden"
          style={{ scrollBehavior: 'smooth', WebkitOverflowScrolling: 'touch' }}
        >
          {restaurants.map((r) => (
            <div key={r.id} className="min-w-[280px] max-w-[280px] flex-shrink-0">
              <RestaurantCard restaurant={r} />
            </div>
          ))}
        </div>

        {/* Right arrow */}
        <button
          className="absolute -right-4 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-[#0a0a0f]/90 text-white/70 shadow-lg backdrop-blur transition hover:border-white/25 hover:text-white disabled:opacity-30 md:flex"
          onClick={() => scroll('right')}
          aria-label="Ver siguientes"
          disabled={restaurants.length <= 4}
        >
          <IconArrowRight size={20} />
        </button>
      </div>

      <div className="flex justify-center">
        <Link
          to="/all-restaurants"
          className="inline-flex items-center gap-2 rounded-full border border-white/15 px-6 py-2.5 text-sm font-medium text-white/80 transition hover:border-white/30 hover:text-white"
        >
          Ver todos los restaurantes
        </Link>
      </div>
    </div>
  )
}
