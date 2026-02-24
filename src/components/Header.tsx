/* Header premium — single-line, full-width, ultra-polished. */

import { Link, useLocation } from 'react-router-dom'
import { useState, useEffect, useMemo } from 'react'

import { useCart } from '../context/CartContext'
import { useUser } from '../context/UserContext'
import { canAccessAdmin, canAccessRestaurantPanel } from '../utils/roles'
import type { Role } from '../utils/roles'
import { IconCart, IconSearch, IconMotorbike, IconNotification, IconUser } from './Icons'
import NotificationBar from './NotificationBar'
import { useNotification } from '../context/NotificationContext'

export default function Header({
  onOpenCart,
  query,
  setQuery,
}: {
  onOpenCart: () => void
  query: string
  setQuery: (q: string) => void
}) {
  const { state } = useCart()
  const count = state.items.reduce((acc, it) => acc + it.quantity, 0)
  const { user, logout } = useUser()
  const role = (user?.role ?? undefined) as Role | undefined
  const canSeeRestaurantPanel = canAccessRestaurantPanel(role)
  const isAdmin = canAccessAdmin(role)
  const [notifOpen, setNotifOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const { notifications, clearNotifications } = useNotification()
  const location = useLocation()

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  const navLinks = useMemo(() => {
    const base = [
      { label: 'Inicio', to: '/' },
      { label: 'Restaurantes', to: '/all-restaurants' },
      { label: 'Nosotros', to: '/sobre-nosotros' },
    ]
    if (isAdmin) base.push({ label: 'Solicitudes', to: '/admin/solicitudes' })
    return base
  }, [isAdmin])

  const isActive = (to: string) => (to === '/' ? location.pathname === '/' : location.pathname.startsWith(to))
  const userInitial = user?.email?.charAt(0)?.toUpperCase() ?? ''

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#0f1623]/95 text-white backdrop-blur-2xl shadow-[0_4px_30px_rgba(0,0,0,0.25)]">
      {/* Top accent line */}
      <div className="h-[2px] w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500" />

      <div className="flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        {/* Left: Hamburger (mobile) + Brand */}
        <div className="flex items-center gap-3">
          {/* Hamburger */}
          <button
            type="button"
            className="flex h-9 w-9 flex-col items-center justify-center gap-[5px] rounded-xl border border-white/15 bg-white/10 transition hover:bg-white/15 lg:hidden"
            aria-label="Menú"
            onClick={() => setMenuOpen((p) => !p)}
          >
            <span className={`block h-[2px] w-4 rounded-full bg-white transition-transform ${menuOpen ? 'translate-y-[7px] rotate-45' : ''}`} />
            <span className={`block h-[2px] w-4 rounded-full bg-white transition-opacity ${menuOpen ? 'opacity-0' : ''}`} />
            <span className={`block h-[2px] w-4 rounded-full bg-white transition-transform ${menuOpen ? '-translate-y-[7px] -rotate-45' : ''}`} />
          </button>

          {/* Brand */}
          <Link to="/" className="group flex items-center" aria-label="Inicio">
            <img
              src="/assets/deliLogo.png"
              alt="deli"
              className="h-10 w-auto drop-shadow"
              draggable="false"
            />
          </Link>
        </div>

        {/* Center: Nav + Search */}
        <div className="hidden flex-1 items-center justify-center gap-6 lg:flex">
          <nav className="flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`relative px-4 py-2 text-[13px] font-medium tracking-wide transition ${
                  isActive(link.to)
                    ? 'text-white'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                {link.label}
                {isActive(link.to) && (
                  <span className="absolute inset-x-2 -bottom-[1px] h-[2px] rounded-full bg-gradient-to-r from-emerald-400 to-teal-400" />
                )}
              </Link>
            ))}
          </nav>

          {/* Search */}
          <div className="flex w-full max-w-xs items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 transition focus-within:border-emerald-300/60 focus-within:ring-2 focus-within:ring-emerald-300/30">
            <IconSearch className="h-4 w-4 text-white/60" />
            <input
              id="search-header"
              className="w-full border-0 bg-transparent text-sm text-white placeholder-white/50 focus:outline-none focus:ring-0"
              placeholder="Buscar..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query.trim() && (
              <button
                type="button"
                className="text-[11px] font-medium text-white/60 transition hover:text-white"
                onClick={() => setQuery('')}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          {/* CTA */}
          <Link
            to="/registrar-restaurante"
            className="hidden items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2 text-[12px] font-semibold text-white shadow-[0_8px_30px_rgba(16,185,129,0.35)] transition hover:shadow-[0_8px_40px_rgba(16,185,129,0.5)] lg:inline-flex"
          >
            <IconMotorbike size={14} />
            Registrá tu local
          </Link>

          {/* Panel link */}
          {canSeeRestaurantPanel && (
            <Link
              to="/admin"
              className="hidden rounded-full border border-white/15 px-4 py-2 text-[12px] font-medium text-white/80 transition hover:border-emerald-300/60 hover:text-white lg:inline-flex"
            >
              {role === 'restaurant' ? 'Mi panel' : 'Admin'}
            </Link>
          )}

          {/* Auth */}
          {user ? (
            <>
              <Link
                to="/perfil"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-sm font-semibold text-white transition hover:border-emerald-300/60"
                title="Mi perfil"
              >
                {userInitial || <IconUser className="h-4 w-4" />}
              </Link>
              <button
                type="button"
                className="hidden rounded-full border border-white/15 px-3 py-2 text-[11px] font-medium text-white/70 transition hover:border-emerald-300/60 hover:text-white lg:inline-flex"
                onClick={logout}
              >
                Salir
              </button>
            </>
          ) : (
            <Link
              to="/ingreso"
              className="hidden items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-[12px] font-medium text-white/80 transition hover:border-emerald-300/60 hover:text-white lg:inline-flex"
            >
              <IconUser className="h-4 w-4" />
              Ingresar
            </Link>
          )}

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 transition hover:border-emerald-300/60"
              aria-label="Notificaciones"
              onClick={() => {
                setNotifOpen((p) => !p)
                if (!notifOpen) clearNotifications()
              }}
            >
              <IconNotification className="h-4 w-4 text-white/70" />
              {notifications.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white">
                  {notifications.length}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 top-11 z-50 w-72 rounded-2xl border border-white/10 bg-[#0f1623]/98 p-4 shadow-[0_25px_60px_rgba(0,0,0,0.6)] backdrop-blur-xl">
                <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-white/60">
                  Notificaciones
                </p>
                <div className="mt-3 max-h-52 overflow-y-auto text-white/80">
                  <NotificationBar />
                </div>
                <button
                  className="mt-3 text-[10px] font-medium text-white/60 transition hover:text-white"
                  onClick={() => setNotifOpen(false)}
                >
                  Cerrar
                </button>
              </div>
            )}
          </div>

          {/* Cart */}
          <button
            type="button"
            className="relative flex h-9 items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-4 text-[13px] font-semibold text-white shadow-[0_10px_30px_rgba(16,185,129,0.35)] transition hover:shadow-[0_12px_38px_rgba(16,185,129,0.45)]"
            onClick={onOpenCart}
            aria-label="Carrito"
          >
            <IconCart className="h-4 w-4" />
            <span className="tabular-nums">{count}</span>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="border-t border-white/10 bg-[#0f1623]/98 px-4 pb-5 pt-3 lg:hidden shadow-xl">
          {/* Mobile search */}
          <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5">
            <IconSearch className="h-4 w-4 text-white/60" />
            <input
              className="w-full border-0 bg-transparent text-sm text-white placeholder-white/50 focus:outline-none focus:ring-0"
              placeholder="Buscar..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {/* Mobile nav */}
          <nav className="mt-4 flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`rounded-xl px-4 py-3 text-sm font-medium transition ${
                  isActive(link.to)
                    ? 'bg-white/10 text-white'
                    : 'text-white/70 hover:bg-white/5 hover:text-white'
                }`}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Mobile actions */}
          <div className="mt-4 flex flex-col gap-2">
            <Link
              to="/registrar-restaurante"
              className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-3 text-sm font-semibold text-white shadow"
              onClick={() => setMenuOpen(false)}
            >
              <IconMotorbike size={16} />
              Registrá tu local
            </Link>
            {canSeeRestaurantPanel && (
              <Link
                to="/admin"
                className="rounded-xl border border-white/15 px-4 py-3 text-center text-sm font-medium text-white/80"
                onClick={() => setMenuOpen(false)}
              >
                {role === 'restaurant' ? 'Mi panel' : 'Admin'}
              </Link>
            )}
            {user ? (
              <button
                type="button"
                className="rounded-xl border border-white/15 px-4 py-3 text-sm font-medium text-white/80"
                onClick={() => {
                  logout()
                  setMenuOpen(false)
                }}
              >
                Cerrar sesión
              </button>
            ) : (
              <Link
                to="/ingreso"
                className="rounded-xl border border-white/15 px-4 py-3 text-center text-sm font-medium text-white/80"
                onClick={() => setMenuOpen(false)}
              >
                Ingresar
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
