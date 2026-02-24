/* Card de restaurante — premium dark theme */

import { Link } from 'react-router-dom'

import type { Restaurant } from '../types/domain'
import { isOpenNow } from '../utils/hours'
import { IconClock, IconDelivery } from './Icons'
import { formatNumber } from '../utils/formatNumber'

export default function RestaurantCard({ restaurant }: { restaurant: Restaurant }) {
  const open = isOpenNow(restaurant.hours)

  return (
    <Link
      to={`/restaurant/${restaurant.id}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0f1419]/80 shadow-[0_8px_32px_rgba(0,0,0,0.4)] transition duration-300 hover:-translate-y-1 hover:border-white/20 hover:shadow-[0_16px_48px_rgba(0,0,0,0.5)]"
      aria-label={`Abrir ${restaurant.name}`}
    >
      <div className="relative h-40 w-full overflow-hidden">
        <img
          src={restaurant.image}
          alt={restaurant.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0f1419] via-transparent to-transparent" aria-hidden="true" />
        <span
          className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-md ${
            open
              ? 'border border-emerald-500/30 bg-emerald-500/20 text-emerald-400'
              : 'border border-rose-500/30 bg-rose-500/20 text-rose-400'
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${open ? 'bg-emerald-400' : 'bg-rose-400'}`} />
          {open ? 'Abierto' : 'Cerrado'}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="text-base font-semibold leading-tight text-white group-hover:text-emerald-400 transition-colors">
          {restaurant.name}
        </h3>
        <p className="text-xs text-white/50">{restaurant.categories.join(' · ')}</p>
        <p className="truncate text-xs text-white/40">{restaurant.address}</p>

        <div className="mt-auto flex flex-wrap gap-2 pt-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2 py-1">
            <IconClock className="h-3.5 w-3.5 text-emerald-400" />
            <span className="text-[11px] text-white/70">
              {restaurant.estimatedTime ? `${restaurant.estimatedTime} min` : '30-40 min'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2 py-1">
            <IconDelivery className="h-3.5 w-3.5 text-teal-400" />
            <span className="text-[11px] text-white/70">
              {typeof restaurant.deliveryCost === 'number' ? `$${formatNumber(restaurant.deliveryCost)}` : '$500'}
            </span>
          </div>
          {restaurant.onlyTakeaway && (
            <span className="flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[10px] font-medium text-amber-400">
              Solo retiro
            </span>
          )}
        </div>
      </div>

      {/* Hover glow */}
      <div className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ boxShadow: 'inset 0 0 40px rgba(16,185,129,0.08)' }} />
    </Link>
  )
}
