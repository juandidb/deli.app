/* Router principal. Hoy navega páginas mock; mañana puede incorporar auth/guards. */
import { createBrowserRouter } from 'react-router-dom'

import App from './App'
import AdminPage from './pages/AdminPage'
import AdminRequestsPage from './pages/AdminRequestsPage'
import HomePage from './pages/HomePage'
import RestaurantPage from './pages/RestaurantPage'
import InstructionsPage from './pages/InstructionsPage'
import AboutPage from './pages/AboutPage'
import AllRestaurantsPage from './pages/AllRestaurantsPage'
import ProfilePage from './pages/ProfilePage'
import RegisterRestaurantPage from './pages/RegisterRestaurantPage'
import AuthPage from './pages/AuthPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'restaurant/:id', element: <RestaurantPage /> },
      { path: 'admin', element: <AdminPage /> },
      { path: 'admin/solicitudes', element: <AdminRequestsPage /> },
      { path: 'instrucciones', element: <InstructionsPage /> },
      { path: 'sobre-nosotros', element: <AboutPage /> },
      { path: 'all-restaurants', element: <AllRestaurantsPage /> },
      { path: 'perfil', element: <ProfilePage /> },
      { path: 'registrar-restaurante', element: <RegisterRestaurantPage /> },
      { path: 'ingreso', element: <AuthPage /> },
    ],
  },
])
