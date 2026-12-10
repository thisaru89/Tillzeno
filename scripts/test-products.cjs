const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { openProducts } = require('../dist-electron/database.js')
const dir = fs.mkdtempSync(path.join(os.tmpdir(),'tillzeno-test-'))
let store
try {
  const file = path.join(dir,'test.sqlite')
  store = openProducts(file)
  assert.deepEqual(store.list(), [])
  const input = {name:'Rice',code:'R001',barcode:'001234', buyingPrice:120.25,sellingPrice:150.50,stock:10,lowStock:5}
  const product = store.create(input)
  assert.equal(product.sellingPrice,150.5)
  assert.throws(()=>store.create({...input,code:'r001',barcode:''}), /UNIQUE/)
  assert.throws(()=>store.create({...input,code:'R002'}), /UNIQUE/)
  assert.throws(()=>store.create({...input,code:'R003',barcode:'',stock:-1}), /quantity/)
  assert.throws(()=>store.create({...input,code:'R004',barcode:'',buyingPrice:1.234}), /price/)
  assert.equal(store.update(product.id,{...input,stock:3}).stock,3)
  store.close();store=undefined
  store=openProducts(file)
  assert.equal(store.list()[0].stock,3)
  assert.equal(store.list()[0].barcode,'001234')
  store.remove(product.id)
  assert.deepEqual(store.list(),[])
  assert.throws(()=>store.remove(product.id), /not found/)
  console.log('PASS: create, list, duplicate code/barcode rejection, validation, update, persistence, delete')
} finally { store?.close(); fs.rmSync(dir,{recursive:true,force:true}) }
