import { createContext, useContext, useMemo } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { generateId } from '../utils/id'
import { STORAGE_KEYS } from '../utils/storage'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [users, setUsers] = useLocalStorage(STORAGE_KEYS.users, [])
  const [sessionUserId, setSessionUserId] = useLocalStorage(STORAGE_KEYS.session, null)

  const currentUser = useMemo(
    () => users.find((user) => user.id === sessionUserId) ?? null,
    [users, sessionUserId],
  )

  function register(name, email, password) {
    const normalizedEmail = email.trim().toLowerCase()
    if (users.some((user) => user.email.toLowerCase() === normalizedEmail)) {
      return { success: false, error: 'An account with this email already exists.' }
    }
    const newUser = {
      id: generateId(),
      name: name.trim(),
      email: email.trim(),
      password,
      points: 0,
    }
    setUsers((current) => [...current, newUser])
    setSessionUserId(newUser.id)
    return { success: true }
  }

  function login(email, password) {
    const normalizedEmail = email.trim().toLowerCase()
    const user = users.find((u) => u.email.toLowerCase() === normalizedEmail)
    if (!user || user.password !== password) {
      return { success: false, error: 'Invalid email or password.' }
    }
    setSessionUserId(user.id)
    return { success: true }
  }

  function logout() {
    setSessionUserId(null)
  }

  function addPoints(userId, points) {
    setUsers((current) =>
      current.map((user) =>
        user.id === userId ? { ...user, points: user.points + points } : user,
      ),
    )
  }

  const value = { currentUser, register, login, logout, addPoints }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
