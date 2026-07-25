import { useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import CartItem from '../components/CartItem.jsx'
import CartSummary from '../components/CartSummary.jsx'
import styles from './CartPage.module.css'

export default function CartPage() {
  const { items, itemCount, total } = useCart()
  const { currentUser } = useAuth()
  const navigate = useNavigate()

  function handleCheckout() {
    if (!currentUser || itemCount === 0) return
    navigate('/payment')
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
      />
    </div>
  )
}
