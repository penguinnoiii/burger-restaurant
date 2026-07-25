import { useState } from 'react'
import { Navigate, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import styles from './AccountPage.module.css'

export default function AccountPage() {
  const { currentUser, loading, logout, updateName, resetPassword } = useAuth()
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)

  const [editingName, setEditingName] = useState(false)
  const [nameInput, setNameInput] = useState('')
  const [nameError, setNameError] = useState('')

  const [resettingPassword, setResettingPassword] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')

  // Still restoring the session from the stored token (GET /api/me in
  // flight) — currentUser is null either way at this point, so wait rather
  // than redirect, or a valid session gets bounced through /login on reload.
  if (loading) return null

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

  function startEditingName() {
    setNameInput(currentUser.name)
    setNameError('')
    setEditingName(true)
  }

  async function handleSaveName(event) {
    event.preventDefault()
    const result = await updateName(nameInput)
    if (!result.success) {
      setNameError(result.error)
      return
    }
    setEditingName(false)
  }

  function startResettingPassword() {
    setNewPassword('')
    setConfirmPassword('')
    setPasswordError('')
    setPasswordSuccess('')
    setResettingPassword(true)
  }

  async function handleResetPassword(event) {
    event.preventDefault()
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.')
      return
    }
    const result = await resetPassword(newPassword)
    if (!result.success) {
      setPasswordError(result.error)
      return
    }
    setResettingPassword(false)
    setPasswordSuccess('Password updated.')
  }

  return (
    <div className={styles.page}>
      <h1>My Account</h1>
      <div className={styles.card}>
        {editingName ? (
          <form className={styles.nameForm} onSubmit={handleSaveName}>
            <input
              type="text"
              value={nameInput}
              onChange={(event) => setNameInput(event.target.value)}
              required
            />
            <button type="submit" className={styles.smallButton}>
              Save
            </button>
            <button
              type="button"
              className={styles.smallButton}
              onClick={() => setEditingName(false)}
            >
              Cancel
            </button>
          </form>
        ) : (
          <div className={styles.nameRow}>
            <span>{currentUser.name}</span>
            <button type="button" className={styles.linkButton} onClick={startEditingName}>
              Edit
            </button>
          </div>
        )}
        {nameError && <p className={styles.error}>{nameError}</p>}

        <div>{currentUser.email}</div>
        <div className={styles.pointsRow}>⭐ {currentUser.points} points</div>

        {resettingPassword ? (
          <form className={styles.passwordForm} onSubmit={handleResetPassword}>
            <div className={styles.field}>
              <label htmlFor="newPassword">New password</label>
              <div className={styles.passwordWrapper}>
                <input
                  id="newPassword"
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  className={styles.passwordToggle}
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <div className={styles.field}>
              <label htmlFor="confirmPassword">Confirm new password</label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                minLength={6}
              />
            </div>
            {passwordError && <p className={styles.error}>{passwordError}</p>}
            <div className={styles.passwordActions}>
              <button type="submit" className={styles.smallButton}>
                Save Password
              </button>
              <button
                type="button"
                className={styles.smallButton}
                onClick={() => setResettingPassword(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            className={styles.logoutButton}
            onClick={startResettingPassword}
          >
            Reset Password
          </button>
        )}
        {!resettingPassword && passwordSuccess && (
          <p className={styles.success}>{passwordSuccess}</p>
        )}

        <Link to="/orders" className={styles.logoutButton}>
          Order History
        </Link>

        <button type="button" className={styles.logoutButton} onClick={handleLogout}>
          Log Out
        </button>
      </div>
    </div>
  )
}
