const { spawnSync } = require('node:child_process')
const path = require('node:path')
const electron = require('electron')
for (const name of ['products', 'sales', 'reports', 'settings']) {
  const result = spawnSync(electron, [path.join(__dirname, 'test-' + name + '.cjs')], {
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, stdio: 'inherit'
  })
  if (result.error) { console.error(result.error); process.exit(1) }
  if (result.status !== 0) process.exit(result.status || 1)
}
console.log('All four Tillzeno database test suites passed.')
