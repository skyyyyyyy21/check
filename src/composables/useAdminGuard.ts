// 文件说明：管理端页面守卫：非管理员访问后台时跳转管理员登录页
import { onShow } from '@dcloudio/uni-app'
import { useAuthStore } from '@/store/auth'

export function useAdminGuard() {
  const authStore = useAuthStore()

  onShow(() => {
    if (!authStore.isAdmin) {
      uni.reLaunch({ url: '/pages/admin/login' })
    }
  })
}
