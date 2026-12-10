<div align="center">
  <img src="public/logo.svg" alt="Tillzeno logo" width="92" />
  <h1>Tillzeno</h1>
  <p><strong>Simple retail. Seamless sales.</strong></p>
  <p>Offline-first Windows point of sale for small retail businesses.</p>
  <p>
    <img src="https://img.shields.io/badge/version-1.0.0-2563EB" alt="Version 1.0.0" />
    <img src="https://img.shields.io/badge/platform-Windows-0078D4" alt="Windows" />
    <img src="https://img.shields.io/badge/storage-SQLite-003B57" alt="SQLite" />
    <img src="https://img.shields.io/badge/language-TypeScript-3178C6" alt="TypeScript" />
  </p>
</div>

## Overview

Tillzeno is a desktop POS portfolio project built to simplify everyday retail workflows without a cloud account or an internet connection. It manages inventory, cash sales, receipts, historical transactions and backups on the user's computer.

## Features

| Module | Capabilities |
|---|---|
| Dashboard | Today's sales, gross profit, completed transactions, product counts, low-stock alerts |
| Products | Add, edit, delete, search, optional barcode, buying/selling prices, stock thresholds |
| Point of Sale | Product/barcode search, cart, discounts, cash received and change, stock deduction, receipt printing |
| Sales History | Date filters, revenue and gross profit, pagination, historical receipt viewing and reprinting |
| Settings | Shop details, receipt branding, database backup/restore, storage location |

All monetary values use Sri Lankan Rupees (LKR). Gross profit is revenue after discounts minus recorded product costs; operating expenses are excluded. Only cash payments are supported.

## Application screenshots

Actual Windows screenshots of Tillzeno v1.0.0 with test data. Personal shop details in the Settings screenshot are redacted.

### Dashboard

![Tillzeno dashboard with live sales, stock and gross profit](docs/screenshots/dashboard.webp)

| Point of Sale | Products |
|:---:|:---:|
| ![POS checkout screen](docs/screenshots/point-of-sale.webp) | ![Product and inventory management](docs/screenshots/products.webp) |

| Sales History | Settings |
|:---:|:---:|
| ![Sales history and gross profit reporting](docs/screenshots/sales-history.webp) | ![Shop settings and backup options](docs/screenshots/settings.webp) |

## Installation (Windows)

Download the Windows x64 installer from the [Releases page](https://github.com/thisaru89/Tillzeno/releases) once a release is available. Run the installer and follow the setup wizard. The installed app requires neither Node.js nor npm, and works offline. The installer is not code-signed; Windows may display a publisher warning. Verify the source of the installer before running it.

## Run from source

Requirements: Windows 10/11 x64, Node.js 22.12+ or compatible newer LTS, npm.

```bash
npm ci
node node_modules/electron/install.js
npm run dev
```

The explicit Electron installation command downloads the runtime once, including on npm versions that restrict dependency installation scripts. Internet access is needed only for development dependency installation and packaging.

### Production build and testing

```bash
npm run build
npm start
npm test
```

The automated suites cover product CRUD, duplicate validation, sales calculation, atomic stock deductions, rollback, historical receipts, date filters, gross profit, backup/restore, and database migration. They use isolated temporary databases.

### Create the Windows installer

On Windows:

```bash
npm run package:win
```

The NSIS wizard produces `release/Tillzeno-Setup-1.0.0-x64.exe`, with desktop and Start Menu shortcuts. Packaging does not publish a release automatically.

## Technology stack

- Electron — main, preload and sandboxed desktop renderer
- React, TypeScript, Vite and Tailwind CSS
- Inter (bundled locally) and Lucide React
- SQLite through Electron 45's bundled Node.js runtime
- Electron Builder and NSIS

## Architecture

```text
electron/
  main.ts           Window lifecycle and validated IPC handlers
  preload.ts        Narrow context bridge
  database.ts       SQLite schema, migrations and business logic
  *-types.ts        Shared data contracts
src/
  App.tsx           Desktop layout and navigation
  components/       Shared receipt and presentation logic
  pages/            Dashboard, POS, Products, Sales History, Settings
public/             Local logo and app icons
scripts/            Development launcher and database regression tests
```

The renderer has no Node integration and requests only narrowly scoped operations via the preload bridge. Checkout validates prices and stock in the main process; sales, item snapshots and stock changes commit in a single transaction. Monetary calculations use integer cents.

## Local data and backups

The SQLite database lives in Electron's userData directory. On Windows the actual path is shown in Settings (typically `%APPDATA%\\Tillzeno\\tillzeno.sqlite`). The installer does not intentionally delete app data during uninstall. Backups should be saved to a separate drive. Restore validates the selected compatible backup, creates a safety backup and replaces records transactionally. Previous receipt prices, costs and shop details are retained.

## Scope and limitations

Tillzeno is an internship portfolio project and prototype, not a certified commercial accounting system. There is no cloud sync, online payment processing, user management, returns/refunds workflow or tax reporting. Receipt output depends on the configured Windows printer. Test with sample data before relying on it for real retail operations.

## Author

**Thisaru Nayanajith Wijesinghe** — B.Tech Software Technology undergraduate, University of Vocational Technology.
