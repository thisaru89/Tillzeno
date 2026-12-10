/// <reference types="vite/client" />
interface Window { tillzeno?: { getVersion: () => Promise<string>; products: import('../electron/product-types').ProductApi } }
