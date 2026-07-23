export const STORAGE_KEYS = {
  cart: 'burger_cart',
  users: 'burger_users',
  session: 'burger_session',
}

export function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

export function getUsers() {
  return readJSON(STORAGE_KEYS.users, [])
}

export function saveUsers(users) {
  writeJSON(STORAGE_KEYS.users, users)
}

export function findUserByEmail(email) {
  const normalized = email.trim().toLowerCase()
  return getUsers().find((user) => user.email.toLowerCase() === normalized)
}
