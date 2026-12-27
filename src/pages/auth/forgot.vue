<!-- 文件说明：忘记密码与修改密码页：手机号验证码重置 -->
<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { api } from '@/api'
import { authConfig, isValidPhone } from '@/config/auth'
import { useTheme } from '@/composables/useTheme'
import { useAuthStore } from '@/store/auth'
import { showError } from '@/utils/request'
import NavBar from '@/components/NavBar.vue'

const { themeClass } = useTheme()
const authStore = useAuthStore()

const mode = ref<'forgot' | 'change'>('forgot')
const phone = ref('')
const code = ref('')
const password = ref('')
const confirmPassword = ref('')
const countdown = ref(0)
const sending = ref(false)
const loading = ref(false)
let timer: ReturnType<typeof setInterval> | null = null

const title = () => (mode.value === 'change' ? '修改密码' : '忘记密码')

function startCountdown(seconds: number) {
  countdown.value = seconds
  if (timer) clearInterval(timer)
  timer = setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0 && timer) {
      clearInterval(timer)
      timer = null
    }
  }, 1000)
}

async function sendCode() {
  if (countdown.value > 0) return
  if (!isValidPhone(phone.value)) {
    uni.showToast({ title: '请输入正确的手机号', icon: 'none' })
    return
  }

  sending.value = true
  try {
    const result = await api.sendCode(phone.value.trim())
    startCountdown(result.expiresIn)
    if (result.demoCode) {
      uni.showModal({
        title: '演示验证码',
        content: `验证码：${result.demoCode}\n${result.expiresIn} 秒内有效，真实环境将通过短信下发`,
        showCancel: false
      })
    } else {
      uni.showToast({ title: '验证码已发送', icon: 'success' })
    }
  } catch (err) {
    showError(err)
  } finally {
    sending.value = false
  }
}

async function submit() {
  if (!isValidPhone(phone.value)) {
    uni.showToast({ title: '请输入正确的手机号', icon: 'none' })
    return
  }
  if (!code.value.trim()) {
    uni.showToast({ title: '请输入验证码', icon: 'none' })
    return
  }
  if (password.value.length < authConfig.minPasswordLength) {
    uni.showToast({ title: `密码至少 ${authConfig.minPasswordLength} 位`, icon: 'none' })
    return
  }
  if (password.value !== confirmPassword.value) {
    uni.showToast({ title: '两次输入的密码不一致', icon: 'none' })
    return
  }

  loading.value = true
  try {
    await api.resetPassword({
      phone: phone.value.trim(),
      code: code.value.trim(),
      password: password.value
    })
    uni.showToast({ title: '密码已重置', icon: 'success' })
    setTimeout(() => {
      if (mode.value === 'change') uni.navigateBack()
      else uni.redirectTo({ url: '/pages/auth/login' })
    }, 800)
  } catch (err) {
    showError(err)
  } finally {
    loading.value = false
  }
}

function goBack() {
  uni.navigateBack()
}

onLoad((options) => {
  mode.value = options?.mode === 'change' ? 'change' : 'forgot'
  if (mode.value === 'change') phone.value = authStore.phone
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<template>
  <view class="page" :class="themeClass">
    <NavBar :title="title()" />

    <view class="body page-pad">
      <view class="intro">
        <view class="intro-icon">{{ mode === 'change' ? '⌘' : '◇' }}</view>
        <text class="title-lg">{{ mode === 'change' ? '修改密码' : '找回密码' }}</text>
        <text class="text-sm t-muted">使用注册时填写的手机号接收验证码，验证后即可设置新密码</text>
      </view>

      <view class="form-card glass-card">
        <view class="field">
          <text class="field-label text-xs t-muted">注册手机号</text>
          <input
            v-model="phone"
            class="field-input"
            type="number"
            :maxlength="11"
            :disabled="mode === 'change'"
            placeholder="请输入注册时填写的手机号"
            placeholder-class="input-placeholder"
          />
        </view>
        <view class="hairline" />
        <view class="field">
          <text class="field-label text-xs t-muted">验证码</text>
          <view class="row code-row">
            <input
              v-model="code"
              class="field-input grow"
              type="number"
              :maxlength="authConfig.codeLength"
              placeholder="请输入验证码"
              placeholder-class="input-placeholder"
            />
            <view class="code-btn" :class="{ disabled: countdown > 0 }" @tap="sendCode">
              {{ countdown > 0 ? `${countdown}s 后重发` : sending ? '发送中...' : '获取验证码' }}
            </view>
          </view>
        </view>
        <view class="hairline" />
        <view class="field">
          <text class="field-label text-xs t-muted">新密码</text>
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
          <text class="field-label text-xs t-muted">确认新密码</text>
          <input
            v-model="confirmPassword"
            class="field-input"
            :password="true"
            placeholder="再次输入新密码"
            placeholder-class="input-placeholder"
          />
        </view>
      </view>

      <view class="btn-primary submit" :class="{ disabled: loading }" @tap="submit">
        {{ loading ? '提交中...' : '确认重置' }}
      </view>

      <view class="footer row center" @tap="goBack">
        <text class="text-sm link">返回</text>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.body {
  padding-top: 28rpx;
  padding-bottom: 60rpx;
}
.intro {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  margin-bottom: 36rpx;
}
.intro-icon {
  width: 80rpx;
  height: 80rpx;
  border-radius: 26rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40rpx;
  color: var(--primary);
  background: var(--primary-soft);
  border: 1rpx solid var(--border);
  margin-bottom: 8rpx;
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
.code-row {
  gap: 16rpx;
}
.code-btn {
  flex-shrink: 0;
  padding: 14rpx 20rpx;
  border-radius: 16rpx;
  font-size: 23rpx;
  color: var(--primary);
  background: var(--primary-soft);
  border: 1rpx solid var(--primary);
  &.disabled {
    color: var(--text-3);
    background: var(--surface);
    border-color: var(--border);
  }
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
}
.link {
  color: var(--primary);
}
</style>
