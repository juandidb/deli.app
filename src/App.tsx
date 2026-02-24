
import { Outlet } from 'react-router-dom'

import { CartProvider } from './context/CartContext'
import { UIProvider, useUI } from './context/UIContext'
import { UserProvider, useUser } from './context/UserContext'
import { NotificationProvider } from './context/NotificationContext'
import { OrdersProvider } from './context/OrdersContext'
import CartDrawer from './components/CartDrawer'
import Header from './components/Header'
import BottomNav from './components/BottomNav'
import NotificationBar from './components/NotificationBar'


import { useState } from 'react'
import AddressConfirmModal from './components/AddressConfirmModal'


function AppShell() {
  const { cartOpen, setCartOpen, filtersOpen, setFiltersOpen } = useUI();
  const { user, setUser } = useUser();
  const [query, setQuery] = useState('');

  const shouldAskForAddress = Boolean(user && user.role === 'user' && !user.addressConfirmed);
  return (
    <div className="min-h-dvh bg-[#050508] text-white">
      <Header onOpenCart={() => setCartOpen(true)} query={query} setQuery={setQuery} />
      <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-8 lg:px-10">
        <Outlet context={{ query, setQuery }} />
      </main>
      <footer className="border-t border-white/5 bg-[#0a0a0f]">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 lg:px-10">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
            <div>
              <p className="text-sm font-bold text-white">deli.app</p>
              <ul className="mt-3 space-y-2 text-sm text-white/50">
                <li><a href="/" className="transition hover:text-white">Inicio</a></li>
                <li><a href="/all-restaurants" className="transition hover:text-white">Restaurantes</a></li>
                <li><a href="/registrar-restaurante" className="transition hover:text-white">Registra tu restaurante</a></li>
                <li><a href="/sobre-nosotros" className="transition hover:text-white">Sobre nosotros</a></li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-bold text-white">Ayuda</p>
              <ul className="mt-3 space-y-2 text-sm text-white/50">
                <li><a href="mailto:soporte@deli.app" className="transition hover:text-white">Contacto</a></li>
                <li><a href="#" className="transition hover:text-white">Preguntas frecuentes</a></li>
                <li><a href="#" className="transition hover:text-white">Defensa del consumidor</a></li>
                <li><a href="#" className="transition hover:text-white">Botón de arrepentimiento</a></li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-bold text-white">Descargá la app</p>
              <div className="mt-3 flex gap-3">
                <a href="#" aria-label="App Store" className="opacity-70 transition hover:opacity-100"><img src="https://upload.wikimedia.org/wikipedia/commons/6/67/App_Store_%28iOS%29.svg" alt="App Store" className="h-8" /></a>
                <a href="#" aria-label="Google Play" className="opacity-70 transition hover:opacity-100"><img src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg" alt="Google Play" className="h-8" /></a>
              </div>
            </div>
            <div>
              <p className="text-sm font-bold text-white">Seguinos</p>
              <div className="mt-3 flex gap-4">
                <a href="#" aria-label="Facebook" className="text-white/50 transition hover:text-white"><img src="https://www.svgrepo.com/show/475647/facebook-color.svg" alt="Facebook" className="h-6" /></a>
                <a href="#" aria-label="Twitter" className="text-white/50 transition hover:text-white"><img src="https://www.svgrepo.com/show/475689/twitter-color.svg" alt="Twitter" className="h-6" /></a>
                <a href="#" aria-label="Instagram" className="text-white/50 transition hover:text-white"><img src="https://www.svgrepo.com/show/475656/instagram-color.svg" alt="Instagram" className="h-6" /></a>
              </div>
              <p className="mt-4 text-xs text-white/30">Av. Mitre 2142</p>
              <p className="text-xs text-white/30">CUIT 30-12345678-9</p>
            </div>
          </div>
          <div className="mt-10 border-t border-white/5 pt-6 text-center text-xs text-white/30">
            &copy; {new Date().getFullYear()} deli.app S.A. Todos los derechos reservados.
          </div>
        </div>
      </footer>
      <BottomNav
        onGoSearch={() => {}}
        onToggleFilters={() => setFiltersOpen(!filtersOpen)}
        onOpenCart={() => setCartOpen(true)}
      />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
      {user ? (
        <AddressConfirmModal
          open={shouldAskForAddress}
          user={user}
          onCompleted={({ address, phoneNumber }) => {
            setUser({ ...user, deliveryAddress: address, phoneNumber, addressConfirmed: true })
          }}
        />
      ) : null}
      <NotificationBar />
    </div>
  );
}
const App = () => (
  <UIProvider>
    <CartProvider>
      <UserProvider>
        <NotificationProvider>
          <OrdersProvider>
            <AppShell />
          </OrdersProvider>
        </NotificationProvider>
      </UserProvider>
    </CartProvider>
  </UIProvider>
);

export default App;
