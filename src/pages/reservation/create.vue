<!-- 文件说明：创建预约页：日期时段选择与申请提交 -->
<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import type { Equipment } from '@/types'
import { api } from '@/api'
import { isValidPhone } from '@/config/auth'
import { useTheme } from '@/composables/useTheme'
import { useAuthGuard } from '@/composables/useAuthGuard'
import { useAuthStore } from '@/store/auth'
import { useReservationStore } from '@/store/reservation'
import { addDays, formatDate, today } from '@/utils/format'
import { showError } from '@/utils/request'
import NavBar from '@/components/NavBar.vue'

const { themeClass } = useTheme()
useAuthGuard()
const authStore = useAuthStore()
const reservationStore = useReservationStore()

const detail = ref<Equipment | null>(null)
const date = ref(today())
const startTime = ref('09:00')
const endTime = ref('11:00')
const purpose = ref('')
const contactPhone = ref('')
const remark = ref('')
const submitting = ref(false)

const dateOptions = computed(() => [
  { value: today(), label: '今天' },
  { value: addDays(1), label: '明天' },
  ...Array.from({ length: 5 }, (_, i) => {
    const value = addDays(i + 2)
    return { value, label: formatDate(value).split(' ')[0] }
  })
])

async function loadDetail(id: string) {
  try {
    detail.value = await api.getEquipmentDetail(id)
  } catch (err) {
    showError(err)
  }
}

function onStartChange(e: { detail: { value: string } }) {
  startTime.value = e.detail.value
}

function onEndChange(e: { detail: { value: string } }) {
  endTime.value = e.detail.value
}

async function submit() {
  if (!detail.value) return
  if (!purpose.value.trim()) {
    uni.showToast({ title: '请填写借用用途', icon: 'none' })
    return
  }
  if (!isValidPhone(contactPhone.value)) {
    uni.showToast({ title: '请填写正确的联系方式', icon: 'none' })
    return
  }
  if (startTime.value >= endTime.value) {
    uni.showToast({ title: '结束时间需晚于开始时间', icon: 'none' })
    return
  }

  submitting.value = true
  try {
    const item = await api.createReservation(
      {
        equipmentId: detail.value.id,
        date: date.value,
        startTime: startTime.value,
        endTime: endTime.value,
        purpose: purpose.value.trim(),
        contactPhone: contactPhone.value.trim(),
        remark: remark.value.trim() || undefined
      },
      authStore.studentId
    )
    reservationStore.add(item)
    uni.showToast({ title: '预约提交成功', icon: 'success' })
    setTimeout(() => uni.switchTab({ url: '/pages/reservation/list' }), 900)
  } catch (err) {
    showError(err)
  } finally {
    submitting.value = false
  }
}

onLoad((options) => {
  contactPhone.value = authStore.phone
  const id = String(options?.id || '')
  if (id) loadDetail(id)
})
</script>

<template>
  <view class="page" :class="themeClass">
    <NavBar title="预约借用" />

    <view class="body page-pad">
      <!-- 设备摘要 -->
      <view v-if="detail" class="summary glass-card row">
        <view
          class="summary-icon"
          :style="{ color: detail.accent, background: `${detail.accent}1f` }"
          >{{ detail.glyph }}</view
        >
        <view class="col grow summary-info">
          <text class="title-sm">{{ detail.name }}</text>
          <text class="text-xs t-muted">{{ detail.model }} · {{ detail.location }}</text>
        </view>
        <text class="summary-count text-xs t-secondary">可借 {{ detail.available }}</text>
      </view>

      <!-- 借用日期 -->
      <view class="form-card glass-card">
        <view class="form-title row between">
          <text class="title-sm">借用日期</text>
          <text class="text-xs t-muted">选择未来 7 天</text>
        </view>
        <scroll-view scroll-x class="date-scroll hide-scrollbar">
          <view class="date-row">
            <view
              v-for="opt in dateOptions"
              :key="opt.value"
              class="date-item"
              :class="{ active: date === opt.value }"
              @tap="date = opt.value"
            >
              <text class="date-label">{{ opt.label }}</text>
              <text class="date-value">{{ opt.value.slice(5).replace('-', '/') }}</text>
            </view>
          </view>
        </scroll-view>
      </view>

      <!-- 借用时段 -->
      <view class="form-card glass-card">
        <view class="form-title">
          <text class="title-sm">借用时段</text>
        </view>
        <picker mode="time" :value="startTime" @change="onStartChange">
          <view class="picker-row row between">
            <text class="text-sm t-secondary">开始时间</text>
            <view class="row gap-8">
              <text class="picker-value">{{ startTime }}</text>
              <text class="picker-arrow">›</text>
            </view>
          </view>
        </picker>
        <view class="hairline" />
        <picker mode="time" :value="endTime" @change="onEndChange">
          <view class="picker-row row between">
            <text class="text-sm t-secondary">结束时间</text>
            <view class="row gap-8">
              <text class="picker-value">{{ endTime }}</text>
              <text class="picker-arrow">›</text>
            </view>
          </view>
        </picker>
      </view>

      <!-- 借用信息 -->
      <view class="form-card glass-card">
        <view class="form-title">
          <text class="title-sm">借用信息</text>
        </view>
        <text class="field-label text-xs t-muted">借用用途（必填）</text>
        <textarea
          v-model="purpose"
          class="textarea"
          placeholder="例如：数字电路课程实验，观测信号波形"
          placeholder-class="input-placeholder"
          :maxlength="200"
        />
        <view class="hairline" />
        <text class="field-label text-xs t-muted">联系方式（必填）</text>
        <input
          v-model="contactPhone"
          class="field-input"
          type="number"
          :maxlength="11"
          placeholder="用于审核联系，请输入手机号"
          placeholder-class="input-placeholder"
        />
        <view class="hairline" />
        <text class="field-label text-xs t-muted">备注（选填）</text>
        <input
          v-model="remark"
          class="field-input"
          placeholder="其他需要说明的信息"
          placeholder-class="input-placeholder"
          :maxlength="100"
        />
      </view>

      <view class="notice row">
        <text class="notice-mark">i</text>
        <text class="text-xs t-secondary"
          >提交后进入待审核状态，审核通过即可按时段前往实验室领取设备。</text
        >
      </view>
    </view>

    <view class="action-bar" :class="themeClass">
      <view class="action-inner">
        <view class="btn-primary" :class="{ disabled: submitting }" @tap="submit">
          {{ submitting ? '提交中...' : '提交预约申请' }}
        </view>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.body {
  padding-top: 20rpx;
  padding-bottom: 220rpx;
}
.summary {
  padding: 24rpx;
  gap: 20rpx;
}
.summary-icon {
  width: 88rpx;
  height: 88rpx;
  border-radius: 26rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 42rpx;
  flex-shrink: 0;
}
.summary-info {
  gap: 8rpx;
  min-width: 0;
}
.summary-count {
  flex-shrink: 0;
}

.form-card {
  margin-top: 28rpx;
  padding: 28rpx;
}
.form-title {
  margin-bottom: 24rpx;
}
.date-scroll {
  white-space: nowrap;
}
.date-row {
  display: flex;
  flex-direction: row;
  gap: 14rpx;
  padding-right: 8rpx;
}
.date-item {
  width: 116rpx;
  height: 120rpx;
  border-radius: 22rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  background: var(--surface);
  border: 1rpx solid var(--border);
  transition: all 0.2s ease;
  &.active {
    background: var(--primary-soft);
    border-color: var(--primary);
  }
}
.date-label {
  font-size: 22rpx;
  color: var(--text-2);
}
.date-item.active .date-label {
  color: var(--primary);
}
.date-value {
  font-size: 24rpx;
  font-weight: 600;
}

.picker-row {
  padding: 22rpx 0;
}
.picker-value {
  font-size: 30rpx;
  font-weight: 600;
  color: var(--primary);
}
.picker-arrow {
  font-size: 36rpx;
  color: var(--text-3);
  line-height: 1;
}

.field-label {
  display: block;
  margin-bottom: 14rpx;
}
.textarea {
  width: 100%;
  min-height: 160rpx;
  font-size: 27rpx;
  color: var(--text);
  line-height: 1.7;
  margin-bottom: 24rpx;
  background: transparent;
  border: none;
  outline: none;
}
.field-input {
  width: 100%;
  height: 64rpx;
  font-size: 27rpx;
  color: var(--text);
  margin-top: 4rpx;
  background: transparent;
  border: none;
  outline: none;
}
.input-placeholder {
  color: var(--text-3);
}

.notice {
  margin-top: 32rpx;
  gap: 16rpx;
  padding: 24rpx;
  border-radius: 22rpx;
  background: var(--primary-soft);
  border: 1rpx solid var(--border);
  align-items: flex-start;
}
.notice-mark {
  width: 32rpx;
  height: 32rpx;
  flex-shrink: 0;
  border-radius: 50%;
  border: 1rpx solid var(--primary);
  color: var(--primary);
  font-size: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-style: italic;
}

.action-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  background: var(--nav-bg);
  border-top: 1rpx solid var(--border);
  backdrop-filter: blur(30rpx);
  z-index: 800;
}
.action-inner {
  padding: 20rpx 36rpx calc(20rpx + env(safe-area-inset-bottom));
}
.action-btn.disabled {
  opacity: 0.7;
}
</style>
