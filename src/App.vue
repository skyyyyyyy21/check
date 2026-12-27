<!-- 文件说明：根组件：初始化主题、登录态与全局路由守卫 -->
<script setup lang="ts">
import { onLaunch } from '@dcloudio/uni-app'
import { useAppStore } from '@/store/app'
import { useAuthStore } from '@/store/auth'

const appStore = useAppStore()
const authStore = useAuthStore()

const AUTH_PAGES = [
  'pages/auth/login',
  'pages/auth/register',
  'pages/auth/forgot',
  'pages/admin/login'
]
const ADMIN_PAGES = ['pages/admin/index']
// 首页为公开展示页，未登录也可进入，仅刷新数据不强制登录
const PUBLIC_PAGES = ['pages/index/index']

function pagePath(url: string): string {
  return url.split('?')[0].replace(/^\//, '')
}

function isAuthPage(url: string): boolean {
  return AUTH_PAGES.includes(pagePath(url))
}

function isAdminPage(url: string): boolean {
  const path = pagePath(url)
  return ADMIN_PAGES.includes(path) || path.startsWith('pages/admin/')
}

/** 只拦截两类越权：管理页需要管理员、其它页需要登录；不按角色强制跳转，避免守卫互相打架 */
function guard(url: string): boolean {
  const path = pagePath(url)
  if (isAuthPage(url)) return true

  if (isAdminPage(url)) {
    if (authStore.isAdmin) return true
    setTimeout(() => uni.reLaunch({ url: '/pages/admin/login' }), 0)
    return false
  }

  // 首页公开放行。注意：uni-app 切到首页时会产生 url='/' 即空路径，也必须放行，
  // 否则已登录用户在首页会被误判跳登录（二次点击首页跳登录的根因）。
  if (path === '' || PUBLIC_PAGES.includes(path)) return true

  if (authStore.isLogged) return true
  setTimeout(() => uni.reLaunch({ url: '/pages/auth/login' }), 0)
  return false
}

onLaunch(() => {
  appStore.restoreTheme()
  authStore.restore()

  const navMethods = ['navigateTo', 'switchTab', 'redirectTo', 'reLaunch'] as const
  navMethods.forEach((name) => {
    uni.addInterceptor(name, {
      invoke(options) {
        return guard(options.url || '')
      }
    })
  })

  // 未登录时停留在公开首页，不再强制跳转登录页；管理员启动进后台
  if (authStore.isAdmin) {
    setTimeout(() => uni.reLaunch({ url: '/pages/admin/index' }), 0)
  }
})
</script>

<template>
  <!-- uni-app 页面由框架渲染，此处仅承载全局生命周期 -->
</template>

<style lang="scss">
/* 全局样式见 styles/global.scss */
</style>
