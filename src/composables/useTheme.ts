// 文件说明：主题 class 组合函数
import { computed } from 'vue'
import { useAppStore } from '@/store/app'

/** 返回页面根节点需要绑定的主题 class */
export function useTheme() {
  const appStore = useAppStore()
  const themeClass = computed(() => (appStore.theme === 'dark' ? 'theme-dark' : 'theme-light'))
  return { themeClass }
}
