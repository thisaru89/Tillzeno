/// <reference types="vite/client" />
interface Window { tillzeno?: { getVersion: () => Promise<string>; products: import('../electron/product-types').ProductApi; sales: import('../electron/sale-types').SalesApi; settings: import('../electron/settings-types').SettingsApi } }
