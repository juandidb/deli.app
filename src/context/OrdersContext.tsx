import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useUser } from './UserContext'
import { useNotification } from './NotificationContext'
import type { Order, OrderStatus } from '../types/domain'
import type { CartLine } from '../types/domain'

const STORAGE_KEY = 'deli.app:orders'

type CreateOrderInput = {
  restaurantId: string
  restaurantName: string
  items: CartLine[]
  total: number
  customerName: string
  customerAddress: string
  customerEmail?: string | null
  paymentMethod?: 'efectivo' | 'transferencia'
  generalNote?: string
}

type OrdersContextType = {
  orders: Order[]
  createOrder: (input: CreateOrderInput) => string
  updateOrderStatus: (orderId: string, status: OrderStatus) => void
}

const OrdersContext = createContext<OrdersContextType | undefined>(undefined)

export function OrdersProvider({ children }: { children: React.ReactNode }) {
  const { user } = useUser()
  const { addNotification } = useNotification()
  const [orders, setOrders] = useState<Order[]>([])
  const prevStatuses = useRef<Map<string, OrderStatus>>(new Map())
  const prevPendingCount = useRef(0)

  // Hydrate from localStorage once
  useEffect(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null
      if (raw) {
        const parsed = JSON.parse(raw) as Order[]
        setOrders(parsed)
        parsed.forEach((o) => prevStatuses.current.set(o.id, o.status))
        prevPendingCount.current = parsed.filter((o) => o.status === 'pendiente').length
      }
    } catch (e) {
      console.error('No se pudieron leer los pedidos guardados', e)
    }
  }, [])

  // Persist to localStorage
  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(orders))
      }
    } catch (e) {
      console.error('No se pudieron guardar los pedidos', e)
    }
  }, [orders])

  // Notify on status changes (customer) and new pending orders (restaurant)
  useEffect(() => {
    let pendingNow = 0
    for (const order of orders) {
      if (order.status === 'pendiente') pendingNow += 1
      const prev = prevStatuses.current.get(order.id)
      if (prev !== order.status) {
        if (user?.email && order.customerEmail && order.customerEmail === user.email && order.status !== 'pendiente') {
          const accepted = order.status === 'aceptado'
          addNotification(
            `Tu pedido en ${order.restaurantName} fue ${accepted ? 'aprobado' : 'rechazado'}.`,
            accepted ? 'success' : 'error',
          )
        }
      }
      prevStatuses.current.set(order.id, order.status)
    }

    if (user?.role === 'restaurant' && pendingNow > prevPendingCount.current) {
      addNotification('Nuevo pedido pendiente', 'info')
    }
    prevPendingCount.current = pendingNow
  }, [orders, user?.email, user?.role, addNotification])

  const createOrder = (input: CreateOrderInput): string => {
    const order: Order = {
      id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2),
      restaurantId: input.restaurantId,
      restaurantName: input.restaurantName,
      items: input.items,
      total: input.total,
      customerName: input.customerName,
      customerAddress: input.customerAddress,
      customerEmail: input.customerEmail,
      paymentMethod: input.paymentMethod,
      generalNote: input.generalNote,
      status: 'pendiente',
      createdAt: new Date().toISOString(),
    }
    setOrders((prev) => [order, ...prev])
    // Immediate feedback for the creator
    addNotification('Pedido enviado. Espera la confirmación del restaurante.', 'success')
    return order.id
  }

  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)))
  }

  return <OrdersContext.Provider value={{ orders, createOrder, updateOrderStatus }}>{children}</OrdersContext.Provider>
}

export function useOrders() {
  const ctx = useContext(OrdersContext)
  if (!ctx) throw new Error('useOrders must be used within OrdersProvider')
  return ctx
}
