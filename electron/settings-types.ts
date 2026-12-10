export interface ShopSettings { name: string; address: string; phone: string }
export interface StorageInfo { databasePath: string; version: string }
export interface SettingsApi {
  get: () => Promise<ShopSettings>
  save: (input: ShopSettings) => Promise<ShopSettings>
  info: () => Promise<StorageInfo>
  backup: () => Promise<{ path: string } | null>
  restore: () => Promise<{ safetyBackup: string } | null>
}
