<!-- 文件说明：注册页：学号、手机号与密码注册 -->
<script setup lang="ts">
import { ref } from 'vue'
import { api } from '@/api'
import { authConfig } from '@/config/auth'
import { useTheme } from '@/composables/useTheme'
import { showError } from '@/utils/request'
import NavBar from '@/components/NavBar.vue'

const { themeClass } = useTheme()

const studentId = ref('')
const phone = ref('')
const password = ref('')
const confirmPassword = ref('')
const loading = ref(false)

function goBack() {
  uni.navigateBack()
}

async function handleRegister() {
  const sid = studentId.value.trim()
  const mobile = phone.value.trim()

  if (!sid) {
    uni.showToast({ title: '请输入学号', icon: 'none' })
    return
  }
  if (!mobile) {
    uni.showToast({ title: '请输入手机号', icon: 'none' })
    return
  }
  if (!password.value) {
    uni.showToast({ title: '请输入密码', icon: 'none' })
    return
  }
  if (password.value !== confirmPassword.value) {
    uni.showToast({ title: '两次输入的密码不一致', icon: 'none' })
    return
  }

  loading.value = true
  try {
    await api.register({ studentId: sid, password: password.value, phone: mobile })
    uni.showToast({ title: '注册成功', icon: 'success' })
    setTimeout(() => uni.redirectTo({ url: '/pages/auth/login' }), 800)
  } catch (err) {
    showError(err)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <view class="page" :class="themeClass">
    <NavBar title="注册账号" />

    <view class="body page-pad">
      <view class="intro">
        <text class="title-lg">创建账号</text>
        <text class="text-sm t-muted">使用本校学号注册，即可预约实验设备</text>
      </view>

      <view class="form-card glass-card">
        <view class="field">
          <text class="field-label text-xs t-muted">学号</text>
          <input
            v-model="studentId"
            class="field-input"
            placeholder="请输入本校学号"
            placeholder-class="input-placeholder"
          />
          <text class="text-xs t-muted rule-hint">{{ authConfig.studentIdHint }}</text>
        </view>
        <view class="hairline" />
        <view class="field">
          <text class="field-label text-xs t-muted">手机号</text>
          <input
            v-model="phone"
            class="field-input"
            type="number"
            :maxlength="11"
            placeholder="用于找回密码与接收验证码"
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
            placeholder="至少 6 位字符"
            placeholder-class="input-placeholder"
          />
        </view>
        <view class="hairline" />
        <view class="field">
          <text class="field-label text-xs t-muted">确认密码</text>
          <input
            v-model="confirmPassword"
            class="field-input"
            :password="true"
            placeholder="再次输入密码"
            placeholder-class="input-placeholder"
          />
        </view>
      </view>

      <view class="btn-primary submit" :class="{ disabled: loading }" @tap="handleRegister">
        {{ loading ? '注册中...' : '注册' }}
      </view>

      <view class="footer row center">
        <text class="text-sm t-muted">已有账号？</text>
        <text class="text-sm link" @tap="goBack">返回登录</text>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.body {
  padding-top: 24rpx;
  padding-bottom: 60rpx;
}
.intro {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
  margin-bottom: 36rpx;
}
.form-card {
  padding: 12rpx 28rpx;
}
.field {
  padding: 22rpx 0;
  display: flex;
  flex-direction: column;
  gap: 12rpx;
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
.rule-hint {
  line-height: 1.5;
}
.input-placeholder {
  color: var(--text-3);
}
.submit {
  margin-top: 44rpx;
}
.submit.disabled {
  opacity: 0.7;
}
.footer {
  margin-top: 36rpx;
  gap: 8rpx;
}
.link {
  color: var(--primary);
}
</style>
