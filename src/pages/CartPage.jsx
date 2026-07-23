import { useState } from 'react'
import { useCart } from '../context/CartContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { computePoints } from '../utils/pricing'
import CartItem from '../components/CartItem.jsx'
import CartSummary from '../components/CartSummary.jsx'
import styles from './CartPage.module.css'

export default function CartPage() {
  const { items, itemCount, total, clearCart } = useCart()
  const { currentUser, addPoints } = useAuth()
  const [successMessage, setSuccessMessage] = useState('')

  function handleCheckout() {
    if (!currentUser || itemCount === 0) return
    const pointsEarned = computePoints(total)
    addPoints(currentUser.id, pointsEarned)
    clearCart()
    setSuccessMessage(`Order placed! You earned ${pointsEarned} points.`)
  }

  return (
    <div className={styles.page}>
      <h1>Your Cart</h1>

      <div className={styles.list}>
        {items.map((line) => (
          <CartItem key={line.lineId} line={line} />
        ))}
      </div>

      <CartSummary
        total={total}
        itemCount={itemCount}
        isLoggedIn={Boolean(currentUser)}
        onCheckout={handleCheckout}
        successMessage={successMessage}
      />
    </div>
  )
}
