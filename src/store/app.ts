// 文件说明：主题状态：深色/浅色切换与持久化
import { defineStore } from 'pinia'
import { ref } from 'vue'

export type ThemeMode = 'dark' | 'light'
const THEME_KEY = 'lab-app-theme'

export const useAppStore = defineStore('app', () => {
  const theme = ref<ThemeMode>('dark')

  function restoreTheme() {
    try {
      const saved = uni.getStorageSync<string>(THEME_KEY)
      theme.value = saved === 'light' ? 'light' : 'dark'
    } catch {
      theme.value = 'dark'
    }
    applyTheme()
  }

  function applyTheme() {
    // H5 端同步根节点，便于全局滚动区域继承主题变量
    // #ifdef H5
    const root = document.documentElement
    root.classList.remove('theme-dark', 'theme-light')
    root.classList.add(theme.value === 'dark' ? 'theme-dark' : 'theme-light')
    // #endif
  }

  function toggleTheme() {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
    uni.setStorageSync(THEME_KEY, theme.value)
    applyTheme()
  }

  return { theme, restoreTheme, toggleTheme }
})
