import { createContext, useContext, useMemo } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { generateId } from '../utils/id'
import { computeCartTotal, computeUnitPrice } from '../utils/pricing'
import { STORAGE_KEYS } from '../utils/storage'

const CartContext = createContext(null)

function lineKey(baseId, addOns) {
  const addOnIds = addOns.map((addOn) => addOn.id).sort()
  return `${baseId}|${addOnIds.join(',')}`
}

export function CartProvider({ children }) {
  const [items, setItems] = useLocalStorage(STORAGE_KEYS.cart, [])

  function addItem(base, addOns, quantity = 1) {
    const sortedAddOns = [...addOns].sort((a, b) => a.id.localeCompare(b.id))
    const key = lineKey(base.id, sortedAddOns)
    const unitPrice = computeUnitPrice(base.price, sortedAddOns)

    setItems((current) => {
      const existing = current.find(
        (line) => lineKey(line.baseId, line.addOns) === key,
      )
      if (existing) {
        return current.map((line) =>
          line.lineId === existing.lineId
            ? { ...line, quantity: line.quantity + quantity }
            : line,
        )
      }
      return [
        ...current,
        {
          lineId: generateId(),
          baseId: base.id,
          baseName: base.name,
          basePrice: base.price,
          addOns: sortedAddOns,
          unitPrice,
          quantity,
        },
      ]
    })
  }

  function updateQuantity(lineId, quantity) {
    if (quantity <= 0) {
      removeItem(lineId)
      return
    }
    setItems((current) =>
      current.map((line) => (line.lineId === lineId ? { ...line, quantity } : line)),
    )
  }

  function removeItem(lineId) {
    setItems((current) => current.filter((line) => line.lineId !== lineId))
  }

  function clearCart() {
    setItems([])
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
