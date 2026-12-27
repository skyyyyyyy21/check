<!-- 文件说明：登录页：学号与密码登录 -->
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api } from '@/api'
import { useTheme } from '@/composables/useTheme'
import { useAuthStore } from '@/store/auth'
import { useUserStore } from '@/store/user'
import { showError } from '@/utils/request'

const { themeClass } = useTheme()
const authStore = useAuthStore()
const userStore = useUserStore()

const studentId = ref('')
const password = ref('')
const showPassword = ref(false)
const loading = ref(false)
const statusHeight = ref(20)

async function handleLogin() {
  if (!studentId.value.trim()) {
    uni.showToast({ title: '请输入学号', icon: 'none' })
    return
  }
  if (!password.value) {
    uni.showToast({ title: '请输入密码', icon: 'none' })
    return
  }

  loading.value = true
  try {
    const result = await api.login({ studentId: studentId.value.trim(), password: password.value })
    authStore.signIn(result.studentId, result.phone)
    userStore.setProfile(result.profile)
    uni.showToast({ title: '登录成功', icon: 'success' })
    setTimeout(() => uni.switchTab({ url: '/pages/index/index' }), 700)
  } catch (err) {
    showError(err)
  } finally {
    loading.value = false
  }
}

function goRegister() {
  uni.navigateTo({ url: '/pages/auth/register' })
}

function goForgot() {
  uni.navigateTo({ url: '/pages/auth/forgot' })
}

function goAdmin() {
  uni.navigateTo({ url: '/pages/admin/login' })
}

onMounted(() => {
  try {
    statusHeight.value = uni.getSystemInfoSync().statusBarHeight || 20
  } catch {
    statusHeight.value = 20
  }
})
</script>

<template>
  <view class="page" :class="themeClass">
    <view :style="{ height: `${statusHeight}px` }" />

    <view class="brand col center">
      <view class="brand-mark">实</view>
      <text class="title-xl brand-title">欢迎回来</text>
      <text class="text-sm t-muted">校园实验室设备预约平台</text>
    </view>

    <view class="form page-pad">
      <view class="form-card glass-card">
        <view class="field">
          <text class="field-label text-xs t-muted">学号</text>
          <input
            v-model="studentId"
            class="field-input"
            placeholder="请输入本校学号"
            placeholder-class="input-placeholder"
            confirm-type="next"
          />
        </view>
        <view class="hairline" />
        <view class="field">
          <text class="field-label text-xs t-muted">密码</text>
          <view class="row pwd-row">
            <input
              v-model="password"
              class="field-input grow"
              :password="!showPassword"
              placeholder="请输入密码"
              placeholder-class="input-placeholder"
              confirm-type="done"
              @confirm="handleLogin"
            />
            <text class="eye" @tap="showPassword = !showPassword">{{
              showPassword ? '◉' : '○'
            }}</text>
          </view>
        </view>
      </view>

      <view class="links row between">
        <text class="text-sm t-secondary" @tap="goRegister">注册账号</text>
        <text class="text-sm t-secondary" @tap="goForgot">忘记密码？</text>
      </view>

      <view class="btn-primary submit" :class="{ disabled: loading }" @tap="handleLogin">
        {{ loading ? '登录中...' : '登录' }}
      </view>

      <view class="notice">
        <text class="notice-mark">i</text>
        <text class="text-xs t-secondary">仅限本校学生登录，学号需符合本校规则</text>
      </view>

      <view class="demo glass-card">
        <text class="text-xs t-muted">演示账号</text>
        <text class="text-xs t-secondary">202401180032 / 123456</text>
      </view>

      <view class="admin-entry row center" @tap="goAdmin">
        <text class="text-xs t-muted">管理员入口</text>
        <text class="text-xs t-primary-color">进入管理后台 ›</text>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.brand {
  padding-top: 72rpx;
  padding-bottom: 64rpx;
  gap: 16rpx;
  align-items: center;
}
.brand-mark {
  width: 128rpx;
  height: 128rpx;
  border-radius: 40rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 60rpx;
  font-weight: 600;
  color: #fff;
  background: linear-gradient(140deg, var(--primary), var(--accent));
  box-shadow: 0 20rpx 50rpx rgba(59, 91, 219, 0.36);
  margin-bottom: 16rpx;
}
.brand-title {
  letter-spacing: 2rpx;
}

.form-card {
  padding: 12rpx 28rpx;
}
.field {
  padding: 24rpx 0;
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}
.field-label {
  letter-spacing: 1rpx;
}
.field-input {
  width: 100%;
  height: 56rpx;
  font-size: 30rpx;
  color: var(--text);
  background: transparent;
  border: none;
  outline: none;
}
.pwd-row {
  gap: 16rpx;
}
.eye {
  font-size: 34rpx;
  color: var(--text-3);
  padding: 0 8rpx;
}
.input-placeholder {
  color: var(--text-3);
}

.links {
  margin-top: 32rpx;
}
.links text:active {
  color: var(--primary);
}
.submit {
  margin-top: 40rpx;
}
.submit.disabled {
  opacity: 0.7;
}

.notice {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 12rpx;
  margin-top: 28rpx;
  padding: 20rpx 24rpx;
  border-radius: 20rpx;
  background: var(--primary-soft);
  border: 1rpx solid var(--border);
}
.notice-mark {
  width: 30rpx;
  height: 30rpx;
  border-radius: 50%;
  border: 1rpx solid var(--primary);
  color: var(--primary);
  font-size: 19rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-style: italic;
  flex-shrink: 0;
}
.demo {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  margin-top: 24rpx;
  padding: 20rpx 24rpx;
}
.admin-entry {
  margin-top: 24rpx;
  gap: 12rpx;
}
</style>
