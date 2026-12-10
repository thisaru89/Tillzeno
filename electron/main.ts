import { app, BrowserWindow, ipcMain, session, Menu, nativeTheme } from 'electron'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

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
app.setName('Tillzeno')
app.whenReady().then(() => {
  nativeTheme.themeSource = 'light'
  Menu.setApplicationMenu(null)
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false))
  session.defaultSession.setPermissionCheckHandler(() => false)
  ipcMain.handle('app:version', (event) => {
    if (event.senderFrame?.url !== allowedUrl || event.senderFrame !== event.sender.mainFrame) throw new Error('Unauthorized IPC sender')
    return app.getVersion()
  })
  createWindow()
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
})
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
