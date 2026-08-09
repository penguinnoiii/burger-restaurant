import crypto from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import bcrypt from 'bcryptjs'
import db from './db.js'
import { BASE_ITEMS, ADD_ONS } from '../src/data/menuData.js'
import { computeUnitPrice, computeCartTotal, computePoints } from '../src/utils/pricing.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const distPath = path.join(__dirname, '../dist')

const app = express()
app.use(cors())
app.use(express.json())

const insertUser = db.prepare(
  'INSERT INTO users (id, name, email, password_hash, points) VALUES (?, ?, ?, ?, 0)',
)
const findUserByEmail = db.prepare('SELECT * FROM users WHERE email = ?')
const findUserById = db.prepare('SELECT * FROM users WHERE id = ?')
const updateUserPoints = db.prepare('UPDATE users SET points = ? WHERE id = ?')
const updateUserName = db.prepare('UPDATE users SET name = ? WHERE id = ?')
const updateUserPasswordHash = db.prepare('UPDATE users SET password_hash = ? WHERE id = ?')

const insertSession = db.prepare(
  'INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)',
)
const findSession = db.prepare('SELECT * FROM sessions WHERE token = ?')
const deleteSession = db.prepare('DELETE FROM sessions WHERE token = ?')

const selectCart = db.prepare('SELECT * FROM cart_items WHERE owner_id = ?')
const findCartLine = db.prepare(
  'SELECT * FROM cart_items WHERE owner_id = ? AND base_id = ? AND add_ons = ?',
)
const insertCartLine = db.prepare(
  `INSERT INTO cart_items (line_id, owner_id, base_id, base_name, base_price, add_ons, unit_price, quantity)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
)
const updateCartLineQuantity = db.prepare(
  'UPDATE cart_items SET quantity = ? WHERE line_id = ? AND owner_id = ?',
)
const deleteCartLine = db.prepare('DELETE FROM cart_items WHERE line_id = ? AND owner_id = ?')
const deleteCartForOwner = db.prepare('DELETE FROM cart_items WHERE owner_id = ?')
const reassignCartOwner = db.prepare('UPDATE cart_items SET owner_id = ? WHERE owner_id = ?')

const insertOrder = db.prepare(
  `INSERT INTO orders (id, user_id, items, total, points_redeemed, amount_paid, points_earned, created_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
)
const selectOrdersByUser = db.prepare(
  'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
)

function toPublicUser(user) {
  return { id: user.id, name: user.name, email: user.email, points: user.points }
}

function rowToLine(row) {
  return {
    lineId: row.line_id,
    baseId: row.base_id,
    baseName: row.base_name,
    basePrice: row.base_price,
    addOns: JSON.parse(row.add_ons),
    unitPrice: row.unit_price,
    quantity: row.quantity,
  }
}

function getCart(ownerId) {
  return selectCart.all(ownerId).map(rowToLine)
}

function rowToOrder(row) {
  return {
    id: row.id,
    items: JSON.parse(row.items),
    total: row.total,
    pointsRedeemed: row.points_redeemed,
    amountPaid: row.amount_paid,
    pointsEarned: row.points_earned,
    createdAt: row.created_at,
  }
}

// Resolves the logged-in user (if any) from the Authorization header, and the
// cart owner id to use for this request: the user id when logged in,
// otherwise the anonymous per-browser client id sent via X-Client-Id. This is
// what lets a guest build a cart before creating an account.
function identify(req, res, next) {
  const clientId = req.header('X-Client-Id')
  if (!clientId) {
    return res.status(400).json({ error: 'Missing X-Client-Id header.' })
  }
  req.clientId = clientId
  req.userId = null
  req.token = null

  const authHeader = req.header('Authorization')
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length)
    const session = findSession.get(token)
    if (session) {
      req.userId = session.user_id
      req.token = token
    }
  }
  req.ownerId = req.userId ?? req.clientId
  next()
}

function requireAuth(req, res, next) {
  if (!req.userId) {
    return res.status(401).json({ error: 'Login required.' })
  }
  next()
}

app.use('/api', identify)

app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body ?? {}
  if (!name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' })
  }
  const normalizedEmail = email.trim().toLowerCase()
  if (findUserByEmail.get(normalizedEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists.' })
  }

  const id = crypto.randomUUID()
  const passwordHash = bcrypt.hashSync(password, 10)
  insertUser.run(id, name.trim(), normalizedEmail, passwordHash)

  const token = crypto.randomUUID()
  insertSession.run(token, id, new Date().toISOString())
  reassignCartOwner.run(id, req.clientId)

  res.json({ token, user: toPublicUser(findUserById.get(id)) })
})

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body ?? {}
  const normalizedEmail = email?.trim().toLowerCase() ?? ''
  const user = findUserByEmail.get(normalizedEmail)
  if (!user || !bcrypt.compareSync(password ?? '', user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' })
  }

  const token = crypto.randomUUID()
  insertSession.run(token, user.id, new Date().toISOString())
  reassignCartOwner.run(user.id, req.clientId)

  res.json({ token, user: toPublicUser(user) })
})

app.post('/api/auth/logout', requireAuth, (req, res) => {
  deleteSession.run(req.token)
  res.json({ success: true })
})

app.get('/api/me', requireAuth, (req, res) => {
  res.json({ user: toPublicUser(findUserById.get(req.userId)) })
})

app.patch('/api/me', requireAuth, (req, res) => {
  const { name } = req.body ?? {}
  if (!name?.trim()) {
    return res.status(400).json({ error: 'Name is required.' })
  }
  updateUserName.run(name.trim(), req.userId)
  res.json({ user: toPublicUser(findUserById.get(req.userId)) })
})

// A logged-in session is treated as proof enough of identity for this demo,
// so resetting a forgotten password doesn't require the old one.
app.post('/api/me/reset-password', requireAuth, (req, res) => {
  const { newPassword } = req.body ?? {}
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' })
  }
  updateUserPasswordHash.run(bcrypt.hashSync(newPassword, 10), req.userId)
  res.json({ success: true })
})

app.get('/api/cart', (req, res) => {
  res.json(getCart(req.ownerId))
})

app.post('/api/cart', (req, res) => {
  const { baseId, addOnIds, quantity } = req.body ?? {}
  const base = BASE_ITEMS.find((item) => item.id === baseId)
  if (!base || !Number.isInteger(quantity) || quantity < 1) {
    return res.status(400).json({ error: 'Invalid item.' })
  }
  const addOns = (Array.isArray(addOnIds) ? addOnIds : [])
    .map((id) => ADD_ONS.find((addOn) => addOn.id === id))
    .filter(Boolean)
    .sort((a, b) => a.id.localeCompare(b.id))
  const addOnsJson = JSON.stringify(addOns)
  const unitPrice = computeUnitPrice(base.price, addOns)

  const existing = findCartLine.get(req.ownerId, base.id, addOnsJson)
  if (existing) {
    updateCartLineQuantity.run(existing.quantity + quantity, existing.line_id, req.ownerId)
  } else {
    insertCartLine.run(
      crypto.randomUUID(),
      req.ownerId,
      base.id,
      base.name,
      base.price,
      addOnsJson,
      unitPrice,
      quantity,
    )
  }
  res.json(getCart(req.ownerId))
})

app.patch('/api/cart/:lineId', (req, res) => {
  const { quantity } = req.body ?? {}
  if (!Number.isInteger(quantity)) {
    return res.status(400).json({ error: 'Invalid quantity.' })
  }
  if (quantity <= 0) {
    deleteCartLine.run(req.params.lineId, req.ownerId)
  } else {
    updateCartLineQuantity.run(quantity, req.params.lineId, req.ownerId)
  }
  res.json(getCart(req.ownerId))
})

app.delete('/api/cart/:lineId', (req, res) => {
  deleteCartLine.run(req.params.lineId, req.ownerId)
  res.json(getCart(req.ownerId))
})

app.delete('/api/cart', (req, res) => {
  deleteCartForOwner.run(req.ownerId)
  res.json([])
})

app.post('/api/checkout', requireAuth, (req, res) => {
  const items = getCart(req.userId)
  if (items.length === 0) {
    return res.status(400).json({ error: 'Cart is empty.' })
  }
  const total = computeCartTotal(items)
  const user = findUserById.get(req.userId)

  const { redeemPoints = 0 } = req.body ?? {}
  if (!Number.isInteger(redeemPoints) || redeemPoints < 0) {
    return res.status(400).json({ error: 'Invalid points redemption.' })
  }
  if (redeemPoints > user.points) {
    return res.status(400).json({ error: "You don't have that many points." })
  }
  if (redeemPoints > total) {
    return res.status(400).json({ error: 'Cannot redeem more points than the order total.' })
  }

  // 1 point = ฿1 off; points are earned on what was actually paid after the
  // discount, not the pre-discount total.
  const amountPaid = total - redeemPoints
  const pointsEarned = computePoints(amountPaid)
  updateUserPoints.run(user.points - redeemPoints + pointsEarned, req.userId)
  deleteCartForOwner.run(req.userId)

  insertOrder.run(
    crypto.randomUUID(),
    req.userId,
    JSON.stringify(items),
    total,
    redeemPoints,
    amountPaid,
    pointsEarned,
    new Date().toISOString(),
  )

  res.json({
    total,
    pointsRedeemed: redeemPoints,
    amountPaid,
    pointsEarned,
    user: toPublicUser(findUserById.get(req.userId)),
  })
})

app.get('/api/orders', requireAuth, (req, res) => {
  res.json(selectOrdersByUser.all(req.userId).map(rowToOrder))
})

app.use(express.static(distPath))
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile('index.html', { root: distPath })
})

const PORT = process.env.PORT || 4000
app.listen(PORT, () => {
  console.log(`Burger backend listening on http://localhost:${PORT}`)
})
