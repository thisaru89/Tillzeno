import { DatabaseSync } from 'node:sqlite'
import { existsSync } from 'node:fs'
import type { ShopSettings } from './settings-types'
import type { Product, ProductInput } from './product-types'
import type { Receipt, SaleInput, SaleLine, SaleSummary, SalesFilter, SalesReport, DashboardData } from './sale-types'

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
  db.exec(`CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY, request_id TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL,
    subtotal_cents INTEGER NOT NULL, discount_cents INTEGER NOT NULL,
    total_cents INTEGER NOT NULL, cash_cents INTEGER NOT NULL, change_cents INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS sale_items (
    id INTEGER PRIMARY KEY, sale_id INTEGER NOT NULL REFERENCES sales(id),
    product_id INTEGER NOT NULL, name TEXT NOT NULL, code TEXT NOT NULL,
    quantity INTEGER NOT NULL, unit_price_cents INTEGER NOT NULL,
    line_total_cents INTEGER NOT NULL, buying_price_cents INTEGER NOT NULL
  ) STRICT;`)
  db.exec('CREATE INDEX IF NOT EXISTS sales_created_at ON sales(created_at); CREATE INDEX IF NOT EXISTS sale_items_sale_id ON sale_items(sale_id)')
  db.exec(`CREATE TABLE IF NOT EXISTS shop_settings (
    id INTEGER PRIMARY KEY CHECK(id=1), name TEXT NOT NULL, address TEXT NOT NULL, phone TEXT NOT NULL
  ) STRICT; INSERT OR IGNORE INTO shop_settings VALUES (1,'Tillzeno','','');`)
  const saleColumns = db.prepare('PRAGMA table_info(sales)').all().map(row=>row.name)
  for (const column of ['shop_name','shop_address','shop_phone']) {
    if (!saleColumns.includes(column)) db.exec(`ALTER TABLE sales ADD COLUMN ${column} TEXT NOT NULL DEFAULT '${column==='shop_name'?'Tillzeno':''}'`)
  }
  function getSettings(): ShopSettings {
    return {...db.prepare('SELECT name,address,phone FROM shop_settings WHERE id=1').get()} as unknown as ShopSettings
  }
  function saveSettings(input: unknown): ShopSettings {
    if (!input || typeof input!=='object') throw new Error('Invalid shop details.')
    const data=input as ShopSettings
    const read=(value:unknown,max:number,required=false)=>{
      if(typeof value!=='string'||value.trim().length>max||(required&&!value.trim())) throw new Error('Invalid shop details.')
      return value.trim()
    }
    const settings={name:read(data.name,120,true),address:read(data.address,500),phone:read(data.phone,50)}
    db.prepare('UPDATE shop_settings SET name=?,address=?,phone=? WHERE id=1').run(settings.name,settings.address,settings.phone)
    return settings
  }
  function backup(destination: string) {
    if (existsSync(destination)) throw new Error('Choose a new backup filename. Existing files are not overwritten.')
    db.prepare('VACUUM INTO ?').run(destination)
  }
  // Attach the selected SQLite file and copy only known data, never its schema or triggers.
  function restore(source: string) {
    const tables: Record<string,string[]> = {
      products:['id','name','code','barcode','buying_cents','selling_cents','stock','low_stock'],
      sales:['id','request_id','created_at','subtotal_cents','discount_cents','total_cents','cash_cents','change_cents','shop_name','shop_address','shop_phone'],
      sale_items:['id','sale_id','product_id','name','code','quantity','unit_price_cents','line_total_cents','buying_price_cents'],
      shop_settings:['id','name','address','phone']
    }
    db.prepare('ATTACH DATABASE ? AS restore_source').run(source)
    try {
      if (db.prepare('PRAGMA restore_source.integrity_check').all().some(row=>Object.values(row)[0]!=='ok')) throw new Error('Backup integrity check failed.')
      if (db.prepare('PRAGMA restore_source.foreign_key_check').all().length) throw new Error('Backup has invalid sale references.')
      for (const [table,columns] of Object.entries(tables)) {
        const schema=db.prepare('SELECT type FROM restore_source.sqlite_schema WHERE name=?').get(table)
        const actual=db.prepare(`PRAGMA restore_source.table_info(${table})`).all().map(row=>row.name)
        if(schema?.type!=='table'||columns.some(column=>!actual.includes(column)))throw new Error('This is not a compatible Tillzeno backup.')
      }
      if (db.prepare('SELECT COUNT(*) AS n FROM restore_source.shop_settings WHERE id=1').get()?.n!==1) throw new Error('Backup shop settings are missing.')
      const invalidSales=db.prepare(`SELECT 1 FROM restore_source.sales s WHERE subtotal_cents<0 OR discount_cents<0 OR discount_cents>subtotal_cents OR total_cents<>subtotal_cents-discount_cents OR cash_cents<total_cents OR change_cents<>cash_cents-total_cents OR NOT EXISTS(SELECT 1 FROM restore_source.sale_items i WHERE i.sale_id=s.id) OR subtotal_cents<>(SELECT SUM(line_total_cents) FROM restore_source.sale_items i WHERE i.sale_id=s.id) LIMIT 1`).get()
      const invalidLines=db.prepare(`SELECT 1 FROM restore_source.sale_items WHERE quantity<=0 OR unit_price_cents<0 OR buying_price_cents<0 OR line_total_cents<>unit_price_cents*quantity LIMIT 1`).get()
      if(invalidSales||invalidLines)throw new Error('Backup contains invalid sales data.')
      db.exec('BEGIN IMMEDIATE')
      try {
        for (const table of ['sale_items','sales','products','shop_settings']) db.exec('DELETE FROM main.'+table)
        for (const [table,columns] of Object.entries(tables)) {
          const names=columns.join(',')
          db.exec(`INSERT INTO main.${table} (${names}) SELECT ${names} FROM restore_source.${table}`)
        }
        if(db.prepare('PRAGMA main.foreign_key_check').all().length)throw new Error('Restored sales references are invalid.')
        db.exec('COMMIT')
      } catch(e) { db.exec('ROLLBACK');throw e }
    } finally { db.exec('DETACH DATABASE restore_source') }
  }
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
  function receipt(id: number): Receipt {
    const sale = db.prepare(`SELECT id, created_at AS createdAt, subtotal_cents AS subtotalCents,
      discount_cents AS discountCents, total_cents AS totalCents, cash_cents AS cashCents,
      change_cents AS changeCents, shop_name AS shopName, shop_address AS shopAddress, shop_phone AS shopPhone FROM sales WHERE id=?`).get(id) as unknown as Omit<Receipt,'items'|'shop'> & {shopName:string;shopAddress:string;shopPhone:string}
    if (!sale) throw new Error('Sale not found.')
    const items = db.prepare(`SELECT product_id AS productId, name, code, quantity,
      unit_price_cents AS unitPriceCents, line_total_cents AS lineTotalCents
      FROM sale_items WHERE sale_id=? ORDER BY id`).all(id) as unknown as SaleLine[]
    const {shopName,shopAddress,shopPhone,...details}=sale
    return {...details, items, shop:{name:shopName,address:shopAddress,phone:shopPhone}}
  }
  function checkout(input: unknown): Receipt {
    if (!input || typeof input !== 'object') throw new Error('Invalid sale.')
    const sale = input as SaleInput
    const cents = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= 999999999999
    if (typeof sale.requestId !== 'string' || !/^[a-zA-Z0-9-]{16,80}$/.test(sale.requestId)) throw new Error('Invalid sale request.')
    if (!Array.isArray(sale.items) || !sale.items.length || sale.items.length > 500 || !cents(sale.discountCents) || !cents(sale.cashCents)) throw new Error('Invalid sale details.')
    db.exec('BEGIN IMMEDIATE')
    try {
      const existing = db.prepare('SELECT id FROM sales WHERE request_id=?').get(sale.requestId)
      if (existing) { const result = receipt(Number(existing.id)); db.exec('COMMIT'); return result }
      const seen = new Set<number>()
      const lines = sale.items.map(item => {
        if (!item || typeof item !== 'object') throw new Error('Invalid cart item.')
        validId(item.productId)
        if (seen.has(item.productId) || !Number.isSafeInteger(item.quantity) || item.quantity < 1 || !cents(item.expectedPriceCents)) throw new Error('Invalid cart quantity or price.')
        seen.add(item.productId)
        const product = get(item.productId)
        if (product.stock < item.quantity) throw new Error('Insufficient stock for ' + product.name + '.')
        const unitPriceCents = Math.round(product.sellingPrice * 100)
        if (unitPriceCents !== item.expectedPriceCents) throw new Error('Price changed for ' + product.name + '. Refresh the cart.')
        const lineTotalCents = unitPriceCents * item.quantity
        if (!cents(lineTotalCents)) throw new Error('Sale amount is too large.')
        return {product, quantity:item.quantity, unitPriceCents, lineTotalCents}
      })
      const subtotal = lines.reduce((sum,line)=>sum+line.lineTotalCents,0)
      if (!cents(subtotal) || sale.discountCents > subtotal) throw new Error('Invalid discount or sale amount.')
      const total = subtotal - sale.discountCents
      if (sale.cashCents < total) throw new Error('Cash received is insufficient.')
      const shop=getSettings()
      const id = Number(db.prepare('INSERT INTO sales (request_id,created_at,subtotal_cents,discount_cents,total_cents,cash_cents,change_cents,shop_name,shop_address,shop_phone) VALUES (?,?,?,?,?,?,?,?,?,?)').run(sale.requestId,new Date().toISOString(),subtotal,sale.discountCents,total,sale.cashCents,sale.cashCents-total,shop.name,shop.address,shop.phone).lastInsertRowid)
      const addLine = db.prepare('INSERT INTO sale_items (sale_id,product_id,name,code,quantity,unit_price_cents,line_total_cents,buying_price_cents) VALUES (?,?,?,?,?,?,?,?)')
      const reduce = db.prepare('UPDATE products SET stock=stock-? WHERE id=? AND stock>=?')
      for (const line of lines) {
        if (!reduce.run(line.quantity,line.product.id,line.quantity).changes) throw new Error('Stock changed. Try again.')
        addLine.run(id,line.product.id,line.product.name,line.product.code,line.quantity,line.unitPriceCents,line.lineTotalCents,Math.round(line.product.buyingPrice*100))
      }
      const result = receipt(id)
      db.exec('COMMIT')
      return result
    } catch (error) { db.exec('ROLLBACK'); throw error }
  }
  function localDate(date: Date) {
    return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-')
  }
  function boundary(value: unknown, end = false) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Invalid date.')
    const [year,month,day] = value.split('-').map(Number)
    const date = new Date(year,month-1,day)
    if (localDate(date) !== value) throw new Error('Invalid date.')
    if (end) date.setDate(date.getDate()+1)
    return date.toISOString()
  }
  const summarySql = `SELECT s.id,s.created_at AS createdAt,s.total_cents AS totalCents,
      COALESCE(SUM(i.quantity),0) AS units,
      s.total_cents-COALESCE(SUM(i.buying_price_cents*i.quantity),0) AS grossProfitCents
      FROM sales s LEFT JOIN sale_items i ON i.sale_id=s.id`
  function report(input: unknown): SalesReport {
    if (!input || typeof input !== 'object') throw new Error('Invalid sales filter.')
    const {from,to,page} = input as SalesFilter
    if (typeof from !== 'string' || typeof to !== 'string' || !Number.isSafeInteger(page) || page < 1 || page > 1000000 || (from && to && from > to)) throw new Error('Invalid sales filter.')
    const start = from ? boundary(from) : '0000-01-01'
    const end = to ? boundary(to,true) : '9999-12-31'
    const where = ' WHERE s.created_at >= ? AND s.created_at < ?'
    const totals = db.prepare(`SELECT COUNT(*) AS count,COALESCE(SUM(totalCents),0) AS revenueCents,COALESCE(SUM(grossProfitCents),0) AS grossProfitCents FROM (${summarySql}${where} GROUP BY s.id)`).get(start,end) as unknown as Pick<SalesReport,'count'|'revenueCents'|'grossProfitCents'>
    const pageSize = 50
    const actualPage = Math.min(page,Math.max(1,Math.ceil(totals.count/pageSize)))
    const rows = db.prepare(summarySql+where+' GROUP BY s.id ORDER BY s.created_at DESC,s.id DESC LIMIT ? OFFSET ?').all(start,end,pageSize,(actualPage-1)*pageSize) as unknown as SaleSummary[]
    return {...totals,rows,page:actualPage,pageSize}
  }
  function getReceipt(id: unknown) { validId(id); return receipt(id) }
  function dashboard(): DashboardData {
    const date = localDate(new Date())
    const today = report({from:date,to:date,page:1})
    const inventory = db.prepare('SELECT COUNT(*) AS totalProducts,COALESCE(SUM(stock<=low_stock),0) AS lowStockProducts FROM products').get() as unknown as Pick<DashboardData,'totalProducts'|'lowStockProducts'>
    const recent = db.prepare(summarySql+' GROUP BY s.id ORDER BY s.created_at DESC,s.id DESC LIMIT 5').all() as unknown as SaleSummary[]
    return {...inventory,date,todayTransactions:today.count,todaySalesCents:today.revenueCents,todayGrossProfitCents:today.grossProfitCents,recent}
  }
  return { list, create, update, remove, checkout, report, getReceipt, dashboard, getSettings, saveSettings, backup, restore, close: () => db.close() }
}
