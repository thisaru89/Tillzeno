import { DatabaseSync } from 'node:sqlite'
import type { Product, ProductInput } from './product-types'

export function openProducts(filename: string) {
  const db = new DatabaseSync(filename)
  db.exec(`CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL COLLATE NOCASE UNIQUE,
    barcode TEXT UNIQUE,
    buying_cents INTEGER NOT NULL CHECK(buying_cents >= 0),
    selling_cents INTEGER NOT NULL CHECK(selling_cents >= 0),
    stock INTEGER NOT NULL CHECK(stock >= 0),
    low_stock INTEGER NOT NULL CHECK(low_stock >= 0)
  ) STRICT`)
  const columns = 'id, name, code, COALESCE(barcode, \'\') AS barcode, buying_cents / 100.0 AS buyingPrice, selling_cents / 100.0 AS sellingPrice, stock, low_stock AS lowStock'
  const list = () => db.prepare('SELECT ' + columns + ' FROM products ORDER BY name COLLATE NOCASE, id').all() as unknown as Product[]
  function get(id: number) {
    const row = db.prepare('SELECT ' + columns + ' FROM products WHERE id = ?').get(id) as unknown as Product | undefined
    if (!row) throw new Error('Product not found.')
    return row
  }
  function values(input: unknown) {
    if (!input || typeof input !== 'object') throw new Error('Invalid product.')
    const p = input as ProductInput
    const clean = (v: unknown, label: string, required: boolean) => {
      if (typeof v !== 'string' || v.trim().length > 120 || (required && !v.trim())) throw new Error(label + ' is invalid.')
      return v.trim()
    }
    const money = (v: unknown) => {
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 999999999 || Math.abs(v * 100 - Math.round(v * 100)) > 0.0001) throw new Error('Enter a valid price with up to two decimals.')
      return Math.round(v * 100)
    }
    const quantity = (v: unknown) => {
      if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0 || v > 999999999) throw new Error('Enter a valid whole-number quantity.')
      return v
    }
    return [clean(p.name,'Name',true), clean(p.code,'Product code',true), clean(p.barcode,'Barcode',false) || null, money(p.buyingPrice), money(p.sellingPrice), quantity(p.stock), quantity(p.lowStock)] as const
  }
  function validId(id: unknown): asserts id is number {
    if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) throw new Error('Invalid product ID.')
  }
  function create(input: unknown) {
    const v = values(input)
    const result = db.prepare('INSERT INTO products (name,code,barcode,buying_cents,selling_cents,stock,low_stock) VALUES (?,?,?,?,?,?,?)').run(...v)
    return get(Number(result.lastInsertRowid))
  }
  function update(id: unknown, input: unknown) {
    validId(id)
    const result = db.prepare('UPDATE products SET name=?,code=?,barcode=?,buying_cents=?,selling_cents=?,stock=?,low_stock=? WHERE id=?').run(...values(input),id)
    if (!result.changes) throw new Error('Product not found.')
    return get(id)
  }
  function remove(id: unknown) {
    validId(id)
    if (!db.prepare('DELETE FROM products WHERE id=?').run(id).changes) throw new Error('Product not found.')
  }
  return { list, create, update, remove, close: () => db.close() }
}
