import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const db = new DatabaseSync(process.env.DB_PATH || path.join(__dirname, 'burger.db'))

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    points INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS cart_items (
    line_id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL,
    base_id TEXT NOT NULL,
    base_name TEXT NOT NULL,
    base_price INTEGER NOT NULL,
    add_ons TEXT NOT NULL,
    unit_price INTEGER NOT NULL,
    quantity INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    items TEXT NOT NULL,
    total INTEGER NOT NULL,
    points_redeemed INTEGER NOT NULL,
    amount_paid INTEGER NOT NULL,
    points_earned INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );
`)

export default db
