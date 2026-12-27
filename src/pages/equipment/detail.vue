<!-- 文件说明：设备详情页：规格、说明、借用信息与预约入口 -->
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import type { Equipment } from '@/types'
import { api } from '@/api'
import { useTheme } from '@/composables/useTheme'
import { useAuthGuard } from '@/composables/useAuthGuard'
import { equipmentStatusMap } from '@/utils/format'
import { showError } from '@/utils/request'
import NavBar from '@/components/NavBar.vue'
import StatusTag from '@/components/StatusTag.vue'

const { themeClass } = useTheme()
useAuthGuard()
const detail = ref<Equipment | null>(null)
const statusHeight = ref(20)

const status = computed(() => (detail.value ? equipmentStatusMap[detail.value.status] : null))
const canReserve = computed(
  () => detail.value?.status === 'available' && (detail.value?.available || 0) > 0
)
const visualStyle = computed(() => {
  const accent = detail.value?.accent || '#6d8cff'
  return {
    background: `linear-gradient(145deg, ${accent}42 0%, ${accent}12 60%, transparent 100%)`
  }
})

async function loadDetail(id: string) {
  try {
    detail.value = await api.getEquipmentDetail(id)
  } catch (err) {
    showError(err)
  }
}

function reserve() {
  if (!detail.value || !canReserve.value) return
  uni.navigateTo({ url: `/pages/reservation/create?id=${detail.value.id}` })
}

onLoad((options) => {
  const id = String(options?.id || '')
  if (id) loadDetail(id)
})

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
    <NavBar title="设备详情" />

    <view v-if="detail" class="detail-body">
      <!-- 视觉主卡 -->
      <view class="hero page-pad">
        <view class="hero-card" :style="visualStyle">
          <view class="hero-ring" :style="{ borderColor: `${detail.accent}33` }" />
          <view class="hero-ring small" :style="{ borderColor: `${detail.accent}33` }" />
          <text class="hero-glyph" :style="{ color: detail.accent }">{{ detail.glyph }}</text>
          <view class="hero-badge">
            <StatusTag :label="status?.label || ''" :tone="status?.tone || 'muted'" />
          </view>
        </view>

        <view class="title-block">
          <view class="row between">
            <text class="title-xl name">{{ detail.name }}</text>
            <text class="rating">★ {{ detail.rating.toFixed(1) }}</text>
          </view>
          <text class="text-sm t-muted model">{{ detail.model }} · {{ detail.categoryName }}</text>
          <view class="tags row gap-8">
            <text v-for="tag in detail.tags" :key="tag" class="chip tag">{{ tag }}</text>
          </view>
        </view>
      </view>

      <!-- 规格参数 -->
      <view class="section page-pad">
        <view class="title-md section-title">规格参数</view>
        <view class="spec-grid glass-card">
          <view v-for="spec in detail.specs" :key="spec.label" class="spec-item">
            <text class="text-xs t-muted">{{ spec.label }}</text>
            <text class="spec-value">{{ spec.value }}</text>
          </view>
        </view>
      </view>

      <!-- 设备说明 -->
      <view class="section page-pad">
        <view class="title-md section-title">设备说明</view>
        <view class="glass-card desc-card">
          <text class="text-sm t-secondary">{{ detail.description }}</text>
        </view>
      </view>

      <!-- 借用信息 -->
      <view class="section page-pad">
        <view class="title-md section-title">借用信息</view>
        <view class="glass-card info-card">
          <view class="info-row row between">
            <text class="text-sm t-secondary">所属实验室</text>
            <text class="text-sm">{{ detail.department }}</text>
          </view>
          <view class="hairline" />
          <view class="info-row row between">
            <text class="text-sm t-secondary">取件地点</text>
            <text class="text-sm">{{ detail.location }}</text>
          </view>
          <view class="hairline" />
          <view class="info-row row between">
            <text class="text-sm t-secondary">设备总数</text>
            <text class="text-sm">{{ detail.stock }} 台</text>
          </view>
          <view class="hairline" />
          <view class="info-row row between">
            <text class="text-sm t-secondary">当前可借</text>
            <text class="text-sm t-primary-color">{{ detail.available }} 台</text>
          </view>
        </view>
      </view>

      <!-- 温馨提示 -->
      <view class="section page-pad notice-section">
        <view class="notice">
          <text class="notice-mark">i</text>
          <text class="text-xs t-secondary"
            >借用前请确认实验时间安排，预约成功后需在规定时间内到实验室领取，使用完毕后及时归还。</text
          >
        </view>
      </view>
    </view>

    <!-- 底部操作栏 -->
    <view class="action-bar" :class="themeClass">
      <view class="action-inner row between">
        <view class="col">
          <text class="title-sm">可借 {{ detail?.available || 0 }} 台</text>
          <text class="text-xs t-muted">共 {{ detail?.stock || 0 }} 台设备</text>
        </view>
        <view class="btn-primary action-btn" :class="{ disabled: !canReserve }" @tap="reserve">
          {{ canReserve ? '立即预约' : '暂不可借' }}
        </view>
      </view>
      <view :style="{ height: `env(safe-area-inset-bottom)` }" />
    </view>
  </view>
</template>

<style lang="scss" scoped>
.detail-body {
  padding-top: 8rpx;
  padding-bottom: 220rpx;
}
.hero {
  position: relative;
}
.hero-card {
  position: relative;
  height: 360rpx;
  border-radius: 36rpx;
  border: 1rpx solid var(--border);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.hero-ring {
  position: absolute;
  width: 460rpx;
  height: 460rpx;
  border-radius: 50%;
  border: 1rpx solid;
  &.small {
    width: 300rpx;
    height: 300rpx;
  }
}
.hero-glyph {
  font-size: 160rpx;
  font-weight: 200;
  line-height: 1;
}
.hero-badge {
  position: absolute;
  top: 24rpx;
  right: 24rpx;
}
.title-block {
  margin-top: 32rpx;
}
.name {
  display: block;
}
.rating {
  font-size: 28rpx;
  color: var(--warning);
}
.model {
  display: block;
  margin-top: 10rpx;
}
.tags {
  margin-top: 20rpx;
  flex-wrap: wrap;
}
.tag {
  font-size: 20rpx;
  padding: 8rpx 18rpx;
}

.section {
  margin-top: 44rpx;
}
.section-title {
  margin-bottom: 20rpx;
}
.spec-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding: 12rpx;
}
.spec-item {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  padding: 22rpx;
  border-radius: 20rpx;
}
.spec-value {
  font-size: 30rpx;
  font-weight: 600;
}
.desc-card {
  padding: 28rpx;
  line-height: 1.8;
}
.info-card {
  padding: 8rpx 28rpx;
}
.info-row {
  padding: 26rpx 0;
}

.notice {
  display: flex;
  flex-direction: row;
  gap: 16rpx;
  padding: 24rpx;
  border-radius: 22rpx;
  background: var(--primary-soft);
  border: 1rpx solid var(--border);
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
.notice-section {
  margin-bottom: 20rpx;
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
  padding: 20rpx 36rpx;
}
.action-btn {
  width: 300rpx;
}
.action-btn.disabled {
  background: var(--surface-2);
  color: var(--text-3);
  box-shadow: none;
  border: 1rpx solid var(--border);
}
</style>
