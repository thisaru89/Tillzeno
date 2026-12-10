import { app, BrowserWindow, ipcMain, session, Menu, nativeTheme, dialog } from 'electron'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdirSync, realpathSync, statSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { openProducts } from './database'

const dev = !app.isPackaged && process.argv.includes('--dev')
const renderer = path.join(__dirname, '../dist/index.html')
const allowedUrl = dev ? 'http://127.0.0.1:5173/' : pathToFileURL(renderer).href

function createWindow() {
  const window = new BrowserWindow({
    width: 1360, height: 860, minWidth: 960, minHeight: 640,
    title: 'Tillzeno', backgroundColor: '#F8FAFC',
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#FFFFFF', symbolColor: '#0F172A', height: 32 },
    icon: path.join(__dirname, dev ? '../public/icon.png' : '../dist/icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  })
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event) => event.preventDefault())
  if (dev) void window.loadURL(allowedUrl)
  else void window.loadFile(renderer)
}
let products: ReturnType<typeof openProducts> | undefined
app.setName('Tillzeno')
app.whenReady().then(() => {
  if (process.platform === 'win32') app.setAppUserModelId('com.tillzeno.desktop')
  nativeTheme.themeSource = 'light'
  Menu.setApplicationMenu(null)
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false))
  session.defaultSession.setPermissionCheckHandler(() => false)
  ipcMain.handle('app:version', (event) => {
    if (event.senderFrame?.url !== allowedUrl || event.senderFrame !== event.sender.mainFrame) throw new Error('Unauthorized IPC sender')
    return app.getVersion()
  })
  const dataDir = app.getPath('userData')
  mkdirSync(dataDir, { recursive: true })
  const databasePath = path.join(dataDir, 'tillzeno.sqlite')
  const store = openProducts(databasePath)
  products = store
  const handlers = {
    'products:list': () => store.list(),
    'products:create': (input: unknown) => store.create(input),
    'products:update': (id: unknown, input: unknown) => store.update(id, input),
    'products:remove': (id: unknown) => store.remove(id),
    'sales:checkout': (input: unknown) => store.checkout(input),
    'sales:report': (input: unknown) => store.report(input),
    'sales:receipt': (id: unknown) => store.getReceipt(id),
    'sales:dashboard': () => store.dashboard(),
    'settings:get': () => store.getSettings(),
    'settings:save': (input: unknown) => store.saveSettings(input),
    'settings:info': () => ({databasePath,version:app.getVersion()})
  }
  for (const [channel, handler] of Object.entries(handlers)) {
    ipcMain.handle(channel, (event, ...args: unknown[]) => {
      if (event.senderFrame?.url !== allowedUrl || event.senderFrame !== event.sender.mainFrame) throw new Error('Unauthorized IPC sender')
      try {
        return (handler as (...args: unknown[]) => unknown)(...args)
      } catch (error) {
        if (error instanceof Error && /UNIQUE constraint failed/.test(error.message)) throw new Error('Product code or barcode already exists.')
        throw error
      }
    })
  }
  let fileOperation=false
  ipcMain.handle('settings:backup', async (event) => {
    if (event.senderFrame?.url !== allowedUrl || event.senderFrame !== event.sender.mainFrame) throw new Error('Unauthorized IPC sender')
    if(fileOperation)throw new Error('Another backup operation is running.')
    fileOperation=true
    try {
      const owner=BrowserWindow.fromWebContents(event.sender)!
      const chosen=await dialog.showSaveDialog(owner,{title:'Save Tillzeno backup',defaultPath:'Tillzeno-backup-'+new Date().toISOString().replace(/[:.]/g,'-')+'.sqlite',filters:[{name:'SQLite backup',extensions:['sqlite']}]})
      if(chosen.canceled||!chosen.filePath)return null
      store.backup(chosen.filePath)
      return {path:chosen.filePath}
    } finally {fileOperation=false}
  })
  ipcMain.handle('settings:restore', async (event) => {
    if (event.senderFrame?.url !== allowedUrl || event.senderFrame !== event.sender.mainFrame) throw new Error('Unauthorized IPC sender')
    if(fileOperation)throw new Error('Another backup operation is running.')
    fileOperation=true
    try {
      const owner=BrowserWindow.fromWebContents(event.sender)!
      const chosen=await dialog.showOpenDialog(owner,{title:'Select Tillzeno backup',properties:['openFile'],filters:[{name:'SQLite backup',extensions:['sqlite']}]})
      if(chosen.canceled||!chosen.filePaths[0])return null
      const source=chosen.filePaths[0]
      const src=statSync(source),dest=statSync(databasePath)
      if(realpathSync(source)===realpathSync(databasePath)||(src.ino!==0&&src.ino===dest.ino&&src.dev===dest.dev))throw new Error('Select a separate backup file.')
      const confirm=await dialog.showMessageBox(owner,{type:'warning',title:'Restore backup?',message:'Replace all current Tillzeno business data?',detail:'Products, sales and shop settings will be replaced with the selected backup. A safety backup of your current data will be saved first.',buttons:['Cancel','Restore backup'],defaultId:0,cancelId:0,noLink:true})
      if(confirm.response!==1)return null
      const backupDir=path.join(dataDir,'backups')
      mkdirSync(backupDir,{recursive:true})
      const safetyBackup=path.join(backupDir,'before-restore-'+randomUUID()+'.sqlite')
      store.backup(safetyBackup)
      try { store.restore(source) } catch(error) { throw new Error((error instanceof Error ? error.message : 'Restore failed.')+' Safety backup: '+safetyBackup) }
      return {safetyBackup}
    } finally {fileOperation=false}
  })
  ipcMain.handle('sales:print', (event) => {
    if (event.senderFrame?.url !== allowedUrl || event.senderFrame !== event.sender.mainFrame) throw new Error('Unauthorized IPC sender')
    return new Promise<void>((resolve,reject) => {
      event.sender.print({ silent:false, printBackground:false }, (success, reason) => {
        if (success) resolve()
        else reject(new Error(reason || 'Printing was cancelled.'))
      })
    })
  })
  createWindow()
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
})
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })

app.on('will-quit', () => products?.close())
