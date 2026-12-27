<!-- 文件说明：管理端设备详情：完整字段查看与编辑、删除操作 -->
<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import type { Equipment } from '@/types'
import { api } from '@/api'
import { useTheme } from '@/composables/useTheme'
import { useAdminGuard } from '@/composables/useAdminGuard'
import { equipmentStatusMap } from '@/utils/format'
import { showError } from '@/utils/request'
import NavBar from '@/components/NavBar.vue'
import StatusTag from '@/components/StatusTag.vue'

const { themeClass } = useTheme()
useAdminGuard()

const detail = ref<Equipment | null>(null)
const equipmentId = ref('')
const deleting = ref(false)

const status = computed(() => (detail.value ? equipmentStatusMap[detail.value.status] : null))
const visualStyle = computed(() => {
  const accent = detail.value?.accent || '#6d8cff'
  return {
    background: `linear-gradient(145deg, ${accent}42 0%, ${accent}12 60%, transparent 100%)`
  }
})
const ringStyle = computed(() => ({ borderColor: `${detail.value?.accent || '#6d8cff'}33` }))
const glyphStyle = computed(() => ({ color: detail.value?.accent || '#6d8cff' }))

const infoRows = computed(() => {
  const item = detail.value
  if (!item) return []
  return [
    { label: '设备编号', value: item.id },
    { label: '设备型号', value: item.model },
    { label: '所属分类', value: item.categoryName },
    { label: '当前状态', value: equipmentStatusMap[item.status].label },
    { label: '存放位置', value: item.location },
    { label: '所属实验室', value: item.department },
    { label: '设备总数', value: `${item.stock} 台` },
    { label: '当前可借', value: `${item.available} 台` },
    { label: '设备评分', value: `★ ${item.rating.toFixed(1)}` }
  ]
})

async function loadDetail() {
  if (!equipmentId.value) return
  try {
    detail.value = await api.adminEquipmentDetail(equipmentId.value)
  } catch (err) {
    showError(err)
  }
}

function goEdit() {
  if (!detail.value) return
  uni.navigateTo({ url: `/pages/admin/equipment-form?id=${detail.value.id}` })
}

function remove() {
  const item = detail.value
  if (!item) return
  uni.showModal({
    title: '删除设备',
    content: `确定删除「${item.name}」吗？删除后不可恢复。`,
    confirmColor: '#fb7185',
    success: async (res) => {
      if (!res.confirm) return
      deleting.value = true
      try {
        await api.adminDeleteEquipment(item.id)
        uni.showToast({ title: '设备已删除', icon: 'success' })
        setTimeout(() => uni.navigateBack(), 700)
      } catch (err) {
        showError(err)
      } finally {
        deleting.value = false
      }
    }
  })
}

onLoad((options) => {
  equipmentId.value = String(options?.id || '')
})

// 从编辑页返回时重新拉取，保证展示的是最新信息
onShow(loadDetail)
</script>

<template>
  <view class="page" :class="themeClass">
    <NavBar title="设备详情" />

    <view v-if="detail" class="detail-body">
      <!-- 视觉主卡 -->
      <view class="hero page-pad">
        <view class="hero-card" :style="visualStyle">
          <view class="hero-ring" :style="ringStyle" />
          <view class="hero-ring small" :style="ringStyle" />
          <text class="hero-glyph" :style="glyphStyle">{{ detail.glyph }}</text>
          <view class="hero-badge">
            <StatusTag :label="status?.label || ''" :tone="status?.tone || 'muted'" />
          </view>
        </view>

        <view class="title-block">
          <view class="row between">
            <text class="title-lg name">{{ detail.name }}</text>
            <text class="rating">★ {{ detail.rating.toFixed(1) }}</text>
          </view>
          <text class="text-sm t-muted model">{{ detail.model }} · {{ detail.categoryName }}</text>
          <view class="tags row gap-8">
            <text v-for="tag in detail.tags" :key="tag" class="chip tag">{{ tag }}</text>
          </view>
        </view>
      </view>

      <!-- 基础信息 -->
      <view class="section page-pad">
        <view class="title-md section-title">基础信息</view>
        <view class="glass-card info-card">
          <template v-for="(row, index) in infoRows" :key="row.label">
            <view class="info-row row between">
              <text class="text-sm t-secondary">{{ row.label }}</text>
              <text class="text-sm">{{ row.value }}</text>
            </view>
            <view v-if="index !== infoRows.length - 1" class="hairline" />
          </template>
        </view>
      </view>

      <!-- 规格参数 -->
      <view v-if="detail.specs.length" class="section page-pad">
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
    </view>
    <view v-else class="loading-tip text-sm t-muted">正在加载设备信息...</view>

    <!-- 底部操作栏 -->
    <view class="action-bar" :class="themeClass">
      <view class="action-inner row gap-16">
        <view class="danger-btn" @tap="remove">{{ deleting ? '删除中...' : '删除设备' }}</view>
        <view class="btn-primary edit-btn" @tap="goEdit">编辑设备</view>
      </view>
      <view :style="{ height: 'env(safe-area-inset-bottom)' }" />
    </view>
  </view>
</template>

<style lang="scss" scoped>
.detail-body {
  padding-top: 8rpx;
  padding-bottom: 220rpx;
}
.loading-tip {
  padding-top: 120rpx;
  text-align: center;
}
.hero-card {
  position: relative;
  height: 320rpx;
  border-radius: 36rpx;
  border: 1rpx solid var(--border);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.hero-ring {
  position: absolute;
  width: 420rpx;
  height: 420rpx;
  border-radius: 50%;
  border: 1rpx solid;
  &.small {
    width: 280rpx;
    height: 280rpx;
  }
}
.hero-glyph {
  font-size: 140rpx;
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
.info-card {
  padding: 8rpx 28rpx;
}
.info-row {
  padding: 24rpx 0;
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
.danger-btn,
.edit-btn {
  flex: 1;
  height: 92rpx;
}
.danger-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 24rpx;
  font-size: 29rpx;
  color: var(--danger);
  background: rgba(251, 113, 133, 0.08);
  border: 1rpx solid rgba(251, 113, 133, 0.3);
  &:active {
    opacity: 0.75;
  }
}
.edit-btn {
  height: 92rpx;
}
</style>
