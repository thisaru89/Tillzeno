# Tillzeno
**Simple retail. Seamless sales.**

Phase 1 of a beginner-friendly offline Windows retail POS portfolio project. This is a desktop application shell with mock dashboard data and four placeholder modules. There is no database, checkout, authentication, cloud service, or real transaction storage.

## Requirements
- Windows 10/11, Node.js 22 LTS (or compatible newer LTS), npm.
- Internet for the initial dependency installation only; the built application uses local assets and does not need a server or internet connection.

## Run locally
Open PowerShell or a terminal inside the extracted Tillzeno folder.
```sh
npm install
npm run dev
```
This opens Electron and starts Vite locally for renderer hot reload. Restart development after editing Electron process files. Close the desktop window to stop the development processes.

## Production
```sh
npm run typecheck
npm run build
npm start
```
The last command opens the standalone Electron window from local production files, without Vite. For future Windows installer packaging, run `npm run package:win` on Windows. Installer output goes to release/. Packaging is not required in Phase 1.

## Structure
- electron/main.ts — window lifecycle and restricted IPC handler.
- electron/preload.ts — narrow app-version bridge. No raw IPC or Node APIs exposed.
- src/App.tsx — application shell, collapsible sidebar, module navigation.
- src/pages/ — dashboard and deliberately unfinished module screens.
- src/components/navigation.ts — navigation definitions.
- public/ — local SVG mark and Windows PNG/ICO icons.
- scripts/dev.cjs — development process launcher.
- dist/ and dist-electron/ — generated production output.
- Inter font files are bundled by Vite from @fontsource/inter.

## Security and future development
Context isolation, sandboxing and disabled Node integration protect the renderer. Navigation, popups and permission requests are denied. The production CSP allows only local scripts; development permits Vite refresh injection. The only IPC is a validated, read-only version request. Later, put SQLite in the Electron main process and store its database at `path.join(app.getPath('userData'), 'tillzeno.sqlite')`, not in the installation directory. Add only narrowly scoped, validated IPC methods for business operations. All dashboard figures are fictional sample data.

## Validation
TypeScript checks (renderer and Electron) and the production Vite build were completed successfully. The Electron launch was attempted in the Linux build environment but could not initialize its graphical display. Verify the actual Windows window and navigation locally using the commands above. No Windows installer is included.
