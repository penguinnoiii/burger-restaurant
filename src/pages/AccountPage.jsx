import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import styles from './AccountPage.module.css'

export default function AccountPage() {
  const { currentUser, logout } = useAuth()
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)

  if (!currentUser) {
    // Mid-logout: currentUser clears before navigate('/menu') below takes
    // effect (the two updates aren't guaranteed to land in the same render
    // pass), so render nothing rather than redirect to /login — the redirect
    // guard is only for arriving here already logged out.
    if (loggingOut) return null
    return <Navigate to="/login?redirect=/account" replace />
  }

  function handleLogout() {
    setLoggingOut(true)
    logout()
    navigate('/menu')
  }

  return (
    <div className={styles.page}>
      <h1>My Account</h1>
      <div className={styles.card}>
        <div>{currentUser.name}</div>
        <div>{currentUser.email}</div>
        <div className={styles.pointsRow}>⭐ {currentUser.points} points</div>
        <button type="button" className={styles.logoutButton} onClick={handleLogout}>
          Log Out
        </button>
      </div>
    </div>
  )
}
