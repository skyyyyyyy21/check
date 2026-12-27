// 文件说明：页面级登录守卫：未登录时跳转登录页
import { onShow } from '@dcloudio/uni-app'
import { useAuthStore } from '@/store/auth'

/**
 * 页面级登录守卫：补充拦截器无法覆盖的 H5 直接改 hash 访问场景。
 * 只判断登录态，不在此处限制角色；角色隔离由管理页的 useAdminGuard 处理，
 * 避免学生页与管理页守卫互相跳转。
 */
export function useAuthGuard() {
  const authStore = useAuthStore()

  onShow(() => {
    if (!authStore.isLogged) {
      uni.reLaunch({ url: '/pages/auth/login' })
    }
  })
}
