import { Link } from 'react-router-dom'
import styles from './CartSummary.module.css'

export default function CartSummary({ total, itemCount, isLoggedIn, onCheckout }) {
  if (itemCount === 0) {
    return (
      <div className={styles.summary}>
        <p className={styles.empty}>Your cart is empty.</p>
      </div>
    )
  }

  return (
    <div className={styles.summary}>
      <div className={styles.totalRow}>
        <span>Total</span>
        <span>฿{total}</span>
      </div>

      {!isLoggedIn && (
        <p className={styles.loginPrompt}>
          <Link to="/login?redirect=/cart">Log in</Link> to checkout and earn points.
        </p>
      )}

      <button
        type="button"
        className={styles.checkoutButton}
        onClick={onCheckout}
        disabled={!isLoggedIn}
      >
        Proceed to Payment
      </button>
    </div>
  )
}
