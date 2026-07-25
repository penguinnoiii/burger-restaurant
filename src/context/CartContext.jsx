import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { apiFetch } from '../utils/api'
import { computeCartTotal } from '../utils/pricing'
import { useAuth } from './AuthContext.jsx'

const CartContext = createContext(null)

export function CartProvider({ children }) {
  const { currentUser } = useAuth()
  const [items, setItems] = useState([])

  // Refetches whenever the logged-in user changes (login/logout), which also
  // covers the initial load. The backend resolves the cart by user id when
  // logged in, otherwise by the anonymous per-browser client id.
  useEffect(() => {
    apiFetch('/cart')
      .then(setItems)
      .catch(() => setItems([]))
  }, [currentUser?.id])

  async function addItem(base, addOns, quantity = 1) {
    const updated = await apiFetch('/cart', {
      method: 'POST',
      body: { baseId: base.id, addOnIds: addOns.map((addOn) => addOn.id), quantity },
    })
    setItems(updated)
  }

  async function updateQuantity(lineId, quantity) {
    const updated = await apiFetch(`/cart/${lineId}`, { method: 'PATCH', body: { quantity } })
    setItems(updated)
  }

  async function removeItem(lineId) {
    const updated = await apiFetch(`/cart/${lineId}`, { method: 'DELETE' })
    setItems(updated)
  }

  async function clearCart() {
    const updated = await apiFetch('/cart', { method: 'DELETE' })
    setItems(updated)
  }

  async function checkout(redeemPoints = 0) {
    const result = await apiFetch('/checkout', { method: 'POST', body: { redeemPoints } })
    setItems([])
    return result
  }

  const itemCount = useMemo(
    () => items.reduce((sum, line) => sum + line.quantity, 0),
    [items],
  )
  const total = useMemo(() => computeCartTotal(items), [items])

  const value = {
    items,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    checkout,
    itemCount,
    total,
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}
