import { useEffect, useState } from 'react'
import { Navigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { apiFetch } from '../utils/api'
import { computeLineTotal } from '../utils/pricing'
import styles from './OrderHistoryPage.module.css'

export default function OrderHistoryPage() {
  const { currentUser, loading } = useAuth()
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!currentUser) return
    apiFetch('/orders')
      .then(setOrders)
      .catch((err) => setError(err.message))
  }, [currentUser])

  if (loading) return null
  if (!currentUser) return <Navigate to="/login?redirect=/orders" replace />

  return (
    <div className={styles.page}>
      <h1>Order History</h1>

      {error && <p className={styles.error}>{error}</p>}

      {orders === null && !error && <p className={styles.muted}>Loading orders…</p>}

      {orders?.length === 0 && (
        <p className={styles.muted}>
          No orders yet. <Link to="/menu">Browse the menu</Link> to place one.
        </p>
      )}

      <div className={styles.list}>
        {orders?.map((order) => (
          <div key={order.id} className={styles.order}>
            <div className={styles.orderHeader}>
              <span>{new Date(order.createdAt).toLocaleString()}</span>
              <span className={styles.amountPaid}>฿{order.amountPaid}</span>
            </div>

            <div className={styles.items}>
              {order.items.map((line, index) => (
                <div key={index} className={styles.itemRow}>
                  <span>
                    {line.baseName}
                    {line.addOns.length > 0 && ` + ${line.addOns.map((a) => a.name).join(', ')}`}
                    {' × '}
                    {line.quantity}
                  </span>
                  <span>฿{computeLineTotal(line)}</span>
                </div>
              ))}
            </div>

            <div className={styles.orderFooter}>
              <span>Total ฿{order.total}</span>
              {order.pointsRedeemed > 0 && <span>Redeemed {order.pointsRedeemed} pts</span>}
              <span>Earned {order.pointsEarned} pts</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
