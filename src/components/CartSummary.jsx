import { Link } from 'react-router-dom'
import styles from './CartSummary.module.css'

export default function CartSummary({ total, itemCount, isLoggedIn, onCheckout, successMessage }) {
  if (itemCount === 0 && !successMessage) {
    return (
      <div className={styles.summary}>
        <p className={styles.empty}>Your cart is empty.</p>
      </div>
    )
  }

  return (
    <div className={styles.summary}>
      {itemCount > 0 && (
        <div className={styles.totalRow}>
          <span>Total</span>
          <span>฿{total}</span>
        </div>
      )}

      {!isLoggedIn && itemCount > 0 && (
        <p className={styles.loginPrompt}>
          <Link to="/login?redirect=/cart">Log in</Link> to checkout and earn points.
        </p>
      )}

      {itemCount > 0 && (
        <button
          type="button"
          className={styles.checkoutButton}
          onClick={onCheckout}
          disabled={!isLoggedIn}
        >
          Checkout
        </button>
      )}

      {successMessage && <p className={styles.success}>{successMessage}</p>}
    </div>
  )
}
