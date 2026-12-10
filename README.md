# Tillzeno
**Simple retail. Seamless sales.**

Phase 5 of an offline Windows retail POS portfolio project. Product management, cash checkout, sales history, live dashboard, shop settings and database backup/restore are functional. No authentication or cloud services.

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
The last command opens the standalone Electron window from local production files, without Vite. For future Windows installer packaging, run `npm run package:win` on Windows. Installer output goes to release/. Packaging is deferred to a later phase.

## Structure
- electron/main.ts — window lifecycle and restricted IPC handler.
- electron/database.ts — SQLite schema, validation and product CRUD.
- electron/product-types.ts — shared product types.
- electron/preload.ts — narrow app-version and products bridge. No raw IPC or Node APIs exposed.
- src/App.tsx — application shell, collapsible sidebar, module navigation.
- src/pages/ — dashboard, product management and placeholder module screens.
- src/components/navigation.ts — navigation definitions.
- public/ — local SVG mark and Windows PNG/ICO icons.
- scripts/dev.cjs — development process launcher.
- dist/ and dist-electron/ — generated production output.
- Inter font files are bundled by Vite from @fontsource/inter.

## Security and future development
Context isolation, sandboxing and disabled Node integration protect the renderer. Navigation, popups and permission requests are denied. The production CSP allows only local scripts; development permits Vite refresh injection. IPC exposes the app version, validated product and checkout operations, and receipt printing. SQLite runs in the Electron main process and stores its database at `path.join(app.getPath('userData'), 'tillzeno.sqlite')`, not in the installation directory. Add only narrowly scoped, validated IPC methods for business operations. Dashboard sales and product figures come from the local database.

## Validation
TypeScript checks (renderer and Electron), production Vite build and SQLite product CRUD/persistence smoke test were completed successfully. The Electron launch was attempted in the Linux build environment but could not initialize its graphical display. Verify the actual Windows window and navigation locally using the commands above. No Windows installer is included.

## Phase 2 — Product management
Add, edit, search, filter and delete products. Product codes are unique (case-insensitive); optional barcodes are unique and preserve leading zeroes. Prices are stored as integer cents, quantities as nonnegative integers. Products at or below the configured threshold are low stock. The database starts empty and persists in Electron's userData directory (typically %APPDATA%\Tillzeno on Windows). Uses Electron's built-in Node SQLite API, which is experimental in Node 22; no additional native package is required.
On npm installations that block Electron's postinstall, run `node node_modules/electron/install.js` to install the Electron executable.
After building, run the database smoke test on Windows CMD:
```cmd
set ELECTRON_RUN_AS_NODE=1
node_modules\.bin\electron.cmd scripts\test-products.cjs
set ELECTRON_RUN_AS_NODE=
```

## Phase 3 — Point of Sale
Search products by name, code or barcode; scanners that type a barcode followed by Enter are supported. Add items, adjust quantities, enter an optional fixed LKR discount and cash received, then complete the sale. A receipt is displayed and can be sent to the Windows print dialog. Actual printer output and UI should be tested on Windows. Only cash is supported; no online payments.
The main process validates checkout and recalculates totals from database prices using integer cents. Sale header, line-item snapshots and stock deduction commit atomically. An idempotency key prevents duplicate sales on repeated submission. Existing Phase 2 databases migrate automatically by creating sales tables if absent; product records stay intact. Historical names, codes, prices and costs are preserved even if products are later edited or deleted.
After building, run `scripts/test-sales.cjs` the same way as the product smoke test. Sales History and the live dashboard are now available.

## Phase 4 — Sales history and dashboard
All figures come from the SQLite database. The dashboard shows today's completed cash sales, transaction count, product count, low stock count, gross profit and five most recent transactions. Sales History supports inclusive local-calendar date ranges (blank dates mean no bound), 50 records per page, and historical receipt viewing/printing. Gross profit is sale revenue after discounts less the recorded quantity × buying price for each line; it excludes operating expenses. Historical costs and receipts remain unchanged after product edits. Existing data is preserved; indexes are added automatically.
After building, run `scripts/test-reports.cjs` using Electron's Node mode as above.

## Phase 5 — Settings and backup
Shop name, optional address, and phone are saved locally and snapshotted on each new receipt. Older receipts retain Tillzeno branding. The Settings page shows the actual database path and app version.
Backups are consistent SQLite snapshots (VACUUM INTO), include products, sales and shop details, and require a new filename to avoid accidental overwrite. Store copies on a separate disk. Restore accepts compatible Phase 5 Tillzeno backups, validates schema, integrity and sales consistency, asks for confirmation, and saves a safety backup in the userData/backups folder before replacing records transactionally. Invalid backups or failed copies leave live records unchanged. No restart is required. Earlier live databases migrate automatically; Phase 4 backup files without shop details are not accepted as restore sources.
Test using `scripts/test-settings.cjs` in Electron Node mode after building. Windows file dialogs and actual printing need local verification.
