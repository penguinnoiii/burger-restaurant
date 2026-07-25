import { createContext, useContext, useEffect, useState } from 'react'
import { apiFetch, getToken, setToken } from '../utils/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!getToken()) {
      setLoading(false)
      return
    }
    apiFetch('/me')
      .then((data) => setCurrentUser(data.user))
      .catch(() => setToken(null))
      .finally(() => setLoading(false))
  }, [])

  async function register(name, email, password) {
    try {
      const data = await apiFetch('/auth/register', { method: 'POST', body: { name, email, password } })
      setToken(data.token)
      setCurrentUser(data.user)
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  async function login(email, password) {
    try {
      const data = await apiFetch('/auth/login', { method: 'POST', body: { email, password } })
      setToken(data.token)
      setCurrentUser(data.user)
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  async function logout() {
    try {
      await apiFetch('/auth/logout', { method: 'POST' })
    } catch {
      // Session may already be gone server-side; clearing locally still logs the user out.
    }
    setToken(null)
    setCurrentUser(null)
  }

  function syncUser(user) {
    setCurrentUser(user)
  }

  async function updateName(name) {
    try {
      const data = await apiFetch('/me', { method: 'PATCH', body: { name } })
      setCurrentUser(data.user)
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  async function resetPassword(newPassword) {
    try {
      await apiFetch('/me/reset-password', { method: 'POST', body: { newPassword } })
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  const value = {
    currentUser,
    loading,
    register,
    login,
    logout,
    syncUser,
    updateName,
    resetPassword,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
