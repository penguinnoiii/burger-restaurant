import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import styles from './Header.module.css'

export default function Header() {
  const { itemCount } = useCart()
  const { currentUser } = useAuth()

  return (
    <header className={styles.header}>
      <Link to="/menu" className={styles.brand}>
        🍔 Burger Demo
      </Link>
      <nav className={styles.nav}>
        <Link to="/menu" className={styles.link}>
          Menu
        </Link>
        <Link to="/cart" className={styles.link}>
          Cart
          {itemCount > 0 && <span className={styles.badge}>{itemCount}</span>}
        </Link>
        {currentUser ? (
          <>
            <span className={styles.points}>⭐ {currentUser.points} pts</span>
            <Link to="/account" className={styles.link}>
              {currentUser.name}
            </Link>
          </>
        ) : (
          <Link to="/login" className={styles.link}>
            Login
          </Link>
        )}
      </nav>
    </header>
  )
}
