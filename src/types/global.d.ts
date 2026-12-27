// 文件说明：uni-app 全局 API 类型声明
/* 小程序全局 API 的轻量类型声明，便于类型检查；运行时由 uni-app 注入 */
declare const uni: {
  navigateTo(options: { url: string }): void
  switchTab(options: { url: string }): void
  redirectTo(options: { url: string }): void
  navigateBack(options?: { delta?: number }): void
  reLaunch(options: { url: string }): void
  showToast(options: {
    title: string
    icon?: 'success' | 'error' | 'none'
    duration?: number
    mask?: boolean
  }): void
  showLoading(options: { title: string; mask?: boolean }): void
  hideLoading(): void
  showModal(options: {
    title?: string
    content?: string
    showCancel?: boolean
    cancelText?: string
    confirmText?: string
    success?: (res: { confirm: boolean; cancel: boolean }) => void
  }): void
  request(options: Record<string, unknown>): void
  setStorageSync(key: string, value: unknown): void
  getStorageSync<T = unknown>(key: string): T
  removeStorageSync(key: string): void
  stopPullDownRefresh(): void
  setNavigationBarTitle(options: { title: string }): void
  getSystemInfoSync(): { statusBarHeight?: number; windowHeight?: number; platform?: string }
  addInterceptor(
    name: 'navigateTo' | 'switchTab' | 'redirectTo' | 'reLaunch' | 'navigateBack',
    hooks: { invoke?: (options: { url?: string }) => boolean | void }
  ): void
  cloud: Record<string, unknown>
}

declare function getCurrentPages(): Array<Record<string, unknown>>

declare const wx: Record<string, unknown> | undefined
declare const getApp: () => Record<string, unknown>
