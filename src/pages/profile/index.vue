<!-- 文件说明：个人中心：资料、信用、主题、改密与退出登录 -->
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { api } from '@/api'
import { useAppStore } from '@/store/app'
import { useAuthStore } from '@/store/auth'
import { useUserStore } from '@/store/user'
import { useTheme } from '@/composables/useTheme'
import { useAuthGuard } from '@/composables/useAuthGuard'
import { showError } from '@/utils/request'
import type { UserProfile } from '@/types'
import TabBar from '@/components/TabBar.vue'

const appStore = useAppStore()
const authStore = useAuthStore()
const userStore = useUserStore()
const { themeClass } = useTheme()
useAuthGuard()
const statusHeight = ref(20)

const isDark = computed(() => appStore.theme === 'dark')

const menus = [
  { key: 'reservation', icon: '▤', label: '我的预约', desc: '查看借用记录与审核状态' },
  { key: 'favorite', icon: '◇', label: '收藏设备', desc: '常用设备快速访问' },
  { key: 'notice', icon: '◉', label: '消息通知', desc: '预约结果与归还提醒' },
  { key: 'guide', icon: '⌘', label: '借用指南', desc: '设备借用流程说明' },
  { key: 'password', icon: '◇', label: '修改密码', desc: '手机号验证码验证后重置' }
] as const

async function loadProfile() {
  try {
    const profile: UserProfile = await api.getProfile(authStore.studentId)
    userStore.setProfile(profile)
  } catch (err) {
    showError(err)
  }
}

function handleMenu(key: string) {
  if (key === 'reservation') {
    uni.switchTab({ url: '/pages/reservation/list' })
    return
  }
  if (key === 'password') {
    uni.navigateTo({ url: '/pages/auth/forgot?mode=change' })
    return
  }
  uni.showToast({ title: '功能开发中', icon: 'none' })
}

function logout() {
  uni.showModal({
    title: '退出登录',
    content: '确定退出当前账号吗？',
    success: (res) => {
      if (!res.confirm) return
      authStore.signOut()
      userStore.clear()
      uni.reLaunch({ url: '/pages/auth/login' })
    }
  })
}

function toggleTheme() {
  appStore.toggleTheme()
}

onMounted(async () => {
  try {
    statusHeight.value = uni.getSystemInfoSync().statusBarHeight || 20
  } catch {
    statusHeight.value = 20
  }
  await loadProfile()
})
</script>

<template>
  <view class="page page-tab" :class="themeClass">
    <view :style="{ height: `${statusHeight}px` }" />

    <!-- 用户信息 -->
    <view class="hero page-pad">
      <view class="hero-top row">
        <view class="avatar">{{ userStore.profile?.avatarText || '学' }}</view>
        <view class="col user-info">
          <text class="title-lg">{{ userStore.profile?.name || '同学' }}</text>
          <text class="text-xs t-muted">{{
            userStore.profile?.college || '实验室设备预约用户'
          }}</text>
          <text class="text-xs t-muted sid">学号 {{ userStore.profile?.studentId || '--' }}</text>
        </view>
        <view class="verified">✓</view>
      </view>

      <view class="credit row">
        <view class="credit-left col">
          <text class="text-xs t-muted">信用评分</text>
          <text class="credit-value">{{ userStore.profile?.creditScore || '--' }}</text>
        </view>
        <view class="credit-divider" />
        <view class="col grow credit-stat">
          <text class="credit-num">{{ userStore.profile?.borrowCount || 0 }}</text>
          <text class="text-xs t-muted">累计借用</text>
        </view>
        <view class="col grow credit-stat">
          <text class="credit-num">0</text>
          <text class="text-xs t-muted">逾期记录</text>
        </view>
      </view>
    </view>

    <!-- 菜单 -->
    <view class="section page-pad">
      <view class="title-md section-title">常用功能</view>
      <view class="menu-card glass-card">
        <view
          v-for="(menu, index) in menus"
          :key="menu.key"
          class="menu-item"
          @tap="handleMenu(menu.key)"
        >
          <view class="menu-icon">{{ menu.icon }}</view>
          <view class="col grow menu-text">
            <text class="title-sm">{{ menu.label }}</text>
            <text class="text-xs t-muted">{{ menu.desc }}</text>
          </view>
          <text class="arrow">›</text>
          <view v-if="index !== menus.length - 1" class="hairline menu-line" />
        </view>
      </view>
    </view>

    <!-- 偏好设置 -->
    <view class="section page-pad">
      <view class="title-md section-title">偏好设置</view>
      <view class="menu-card glass-card">
        <view class="menu-item single" @tap="toggleTheme">
          <view class="menu-icon theme-icon">{{ isDark ? '☾' : '☀' }}</view>
          <view class="col grow menu-text">
            <text class="title-sm">深色模式</text>
            <text class="text-xs t-muted">切换应用主题外观</text>
          </view>
          <view class="switch" :class="{ on: isDark }">
            <view class="switch-knob" />
          </view>
        </view>
      </view>
    </view>

    <view class="logout-wrap">
      <view class="logout-btn" @tap="logout">退出登录</view>
    </view>

    <view class="footer col center">
      <text class="text-xs t-muted">实验室设备预约小程序 · 用户端 v1.0.0</text>
      <text class="text-xs t-muted">课设前端框架演示</text>
    </view>

    <TabBar :current="3" />
  </view>
</template>

<style lang="scss" scoped>
.hero {
  padding-top: 32rpx;
  padding-bottom: 40rpx;
  background: linear-gradient(180deg, var(--primary-soft) 0%, transparent 100%);
}
.hero-top {
  gap: 24rpx;
}
.avatar {
  width: 120rpx;
  height: 120rpx;
  border-radius: 38rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 52rpx;
  font-weight: 600;
  color: #fff;
  background: linear-gradient(135deg, var(--primary), var(--accent));
  box-shadow: 0 16rpx 40rpx rgba(59, 91, 219, 0.32);
  flex-shrink: 0;
}
.user-info {
  flex: 1;
  gap: 8rpx;
  min-width: 0;
}
.sid {
  letter-spacing: 1rpx;
}
.verified {
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--primary);
  background: var(--primary-soft);
  border: 1rpx solid var(--primary);
  font-size: 24rpx;
  flex-shrink: 0;
}
.credit {
  margin-top: 40rpx;
  padding: 28rpx 32rpx;
  border-radius: 28rpx;
  background: var(--surface);
  border: 1rpx solid var(--border);
  backdrop-filter: blur(20rpx);
}
.credit-left {
  width: 180rpx;
}
.credit-value {
  font-size: 52rpx;
  font-weight: 700;
  color: var(--success);
  line-height: 1.2;
}
.credit-divider {
  width: 1rpx;
  height: 72rpx;
  background: var(--border);
  margin-right: 32rpx;
}
.credit-stat {
  align-items: center;
  gap: 6rpx;
}
.credit-num {
  font-size: 34rpx;
  font-weight: 650;
}

.section {
  margin-top: 44rpx;
}
.section-title {
  margin-bottom: 20rpx;
}
.menu-card {
  padding: 8rpx 24rpx;
}
.menu-item {
  position: relative;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 20rpx;
  padding: 28rpx 0;
  &:active {
    opacity: 0.7;
  }
  &.single {
    padding: 32rpx 0;
  }
}
.menu-line {
  position: absolute;
  bottom: 0;
  left: 76rpx;
  right: 0;
}
.menu-icon {
  width: 56rpx;
  height: 56rpx;
  border-radius: 18rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  color: var(--primary);
  background: var(--primary-soft);
  border: 1rpx solid var(--border);
  flex-shrink: 0;
}
.menu-text {
  gap: 6rpx;
}
.arrow {
  font-size: 38rpx;
  color: var(--text-3);
  line-height: 1;
}
.theme-icon {
  font-size: 32rpx;
}

.switch {
  width: 84rpx;
  height: 48rpx;
  border-radius: 999rpx;
  background: var(--surface-2);
  border: 1rpx solid var(--border-strong);
  padding: 4rpx;
  transition: background 0.25s ease;
  &.on {
    background: var(--primary);
    border-color: var(--primary);
  }
}
.switch-knob {
  width: 38rpx;
  height: 38rpx;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 4rpx 10rpx rgba(0, 0, 0, 0.2);
  transition: transform 0.25s ease;
}
.switch.on .switch-knob {
  transform: translateX(36rpx);
}

.logout-wrap {
  margin-top: 44rpx;
  padding: 0 36rpx;
}
.logout-btn {
  height: 92rpx;
  border-radius: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 29rpx;
  color: var(--danger);
  background: rgba(251, 113, 133, 0.08);
  border: 1rpx solid rgba(251, 113, 133, 0.3);
  &:active {
    opacity: 0.75;
  }
}
.footer {
  margin-top: 40rpx;
  margin-bottom: 40rpx;
  gap: 8rpx;
}
</style>
