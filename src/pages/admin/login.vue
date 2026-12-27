<!-- 文件说明：管理员登录页：独立账号密码入口，与学生端隔离 -->
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api } from '@/api'
import { useTheme } from '@/composables/useTheme'
import { useAuthStore } from '@/store/auth'
import { showError } from '@/utils/request'
import NavBar from '@/components/NavBar.vue'

const { themeClass } = useTheme()
const authStore = useAuthStore()

const username = ref('')
const password = ref('')
const loading = ref(false)
const statusHeight = ref(20)

async function handleLogin() {
  if (!username.value.trim()) {
    uni.showToast({ title: '请输入管理员账号', icon: 'none' })
    return
  }
  if (!password.value) {
    uni.showToast({ title: '请输入密码', icon: 'none' })
    return
  }

  loading.value = true
  try {
    const profile = await api.adminLogin({
      username: username.value.trim(),
      password: password.value
    })
    authStore.signInAdmin(profile)
    uni.showToast({ title: '管理员登录成功', icon: 'success' })
    setTimeout(() => uni.redirectTo({ url: '/pages/admin/index' }), 700)
  } catch (err) {
    showError(err)
  } finally {
    loading.value = false
  }
}

function goStudentLogin() {
  uni.reLaunch({ url: '/pages/auth/login' })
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
    <NavBar title="管理员登录" />
    <view :style="{ height: `${statusHeight}px` }" />

    <view class="body page-pad">
      <view class="admin-hero col center">
        <view class="admin-mark">管</view>
        <text class="title-lg">实验室管理后台</text>
        <text class="text-sm t-muted">审核预约 · 管理借用流程</text>
      </view>

      <view class="form-card glass-card">
        <view class="field">
          <text class="field-label text-xs t-muted">管理员账号</text>
          <input
            v-model="username"
            class="field-input"
            placeholder="请输入管理员账号"
            placeholder-class="input-placeholder"
          />
        </view>
        <view class="hairline" />
        <view class="field">
          <text class="field-label text-xs t-muted">密码</text>
          <input
            v-model="password"
            class="field-input"
            :password="true"
            placeholder="请输入管理员密码"
            placeholder-class="input-placeholder"
            @confirm="handleLogin"
          />
        </view>
      </view>

      <view class="btn-primary submit" :class="{ disabled: loading }" @tap="handleLogin">
        {{ loading ? '登录中...' : '进入管理后台' }}
      </view>

      <view class="demo glass-card">
        <text class="text-xs t-muted">演示管理员</text>
        <text class="text-xs t-secondary">admin / admin123</text>
      </view>

      <view class="footer row center" @tap="goStudentLogin">
        <text class="text-sm link">返回学生登录</text>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.body {
  padding-top: 24rpx;
  padding-bottom: 60rpx;
}
.admin-hero {
  gap: 12rpx;
  margin-bottom: 40rpx;
}
.admin-mark {
  width: 112rpx;
  height: 112rpx;
  border-radius: 36rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 52rpx;
  font-weight: 600;
  color: #fff;
  background: linear-gradient(140deg, #111827, #3b5bdb);
  box-shadow: 0 16rpx 40rpx rgba(17, 24, 39, 0.36);
  margin-bottom: 12rpx;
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
  font-size: 29rpx;
  color: var(--text);
  background: transparent;
  border: none;
  outline: none;
}
.input-placeholder {
  color: var(--text-3);
}
.submit {
  margin-top: 40rpx;
}
.submit.disabled {
  opacity: 0.7;
}
.demo {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  margin-top: 28rpx;
  padding: 20rpx 24rpx;
}
.footer {
  margin-top: 36rpx;
}
.link {
  color: var(--primary);
}
</style>
