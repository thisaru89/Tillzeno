const { spawn } = require('node:child_process')
const path = require('node:path')
const root = path.resolve(__dirname, '..')
function run(module, args) {
  return spawn(process.execPath, [module === 'vite/bin/vite.js' ? path.join(root, 'node_modules', 'vite', 'bin', 'vite.js') : require.resolve(module), ...args], { cwd: root, stdio: 'inherit' })
}
let vite, electron
function stop() { vite?.kill(); electron?.kill() }
process.on('SIGINT', () => { stop(); process.exit(0) })
process.on('SIGTERM', () => { stop(); process.exit(0) })
const compile = run('typescript/bin/tsc', ['-p', 'tsconfig.electron.json'])
compile.on('exit', async code => {
  if (code !== 0) return process.exit(code || 1)
  vite = run('vite/bin/vite.js', [])
  // Wait for Vite before opening the desktop window.
  vite.on('exit', code => { electron?.kill(); process.exit(code || 0) })
  for (let i = 0; i < 100; i++) {
    try {
      const response = await fetch('http://127.0.0.1:5173/')
      if (response.ok) {
        electron = run('electron/cli.js', ['.', '--dev'])
        electron.on('exit', code => { stop(); process.exit(code || 0) })
        return
      }
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 200))
  }
  stop(); console.error('Vite did not start.'); process.exit(1)
})
