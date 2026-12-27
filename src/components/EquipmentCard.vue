<!-- 文件说明：设备卡片组件：支持横排和网格布局 -->
<script setup lang="ts">
import { computed } from 'vue'
import type { Equipment } from '@/types'
import { equipmentStatusMap } from '@/utils/format'
import StatusTag from './StatusTag.vue'

const props = withDefaults(defineProps<{ item: Equipment; layout?: 'row' | 'column' }>(), {
  layout: 'row'
})

const status = computed(() => equipmentStatusMap[props.item.status])
const visualStyle = computed(() => ({
  background: `linear-gradient(140deg, ${props.item.accent}3d 0%, ${props.item.accent}14 52%, transparent 100%)`
}))
const ringStyle = computed(() => ({ borderColor: `${props.item.accent}30` }))

function openDetail() {
  uni.navigateTo({ url: `/pages/equipment/detail?id=${props.item.id}` })
}
</script>

<template>
  <view class="eq-card glass-card" :class="`layout-${props.layout}`" @tap="openDetail">
    <view class="eq-visual" :style="visualStyle">
      <view class="eq-ring" :style="ringStyle" />
      <view class="eq-ring inner" :style="ringStyle" />
      <text class="eq-glyph" :style="{ color: props.item.accent }">{{ props.item.glyph }}</text>
      <text class="eq-cat" :style="{ color: props.item.accent }">{{
        props.item.categoryName
      }}</text>
      <view v-if="props.layout === 'column'" class="visual-status">
        <StatusTag :label="status.label" :tone="status.tone" />
      </view>
    </view>

    <view class="eq-body">
      <view class="row between gap-8">
        <text class="eq-name title-sm">{{ props.item.name }}</text>
        <StatusTag v-if="props.layout === 'row'" :label="status.label" :tone="status.tone" />
      </view>
      <text class="eq-model text-xs t-muted"
        >{{ props.item.model }} · {{ props.item.location }}</text
      >
      <text v-if="props.layout === 'row'" class="eq-desc text-xs t-secondary">{{
        props.item.description
      }}</text>
      <view class="eq-foot row between">
        <text class="text-xs t-secondary"
          >可借 <text class="t-primary-color">{{ props.item.available }}</text> /
          {{ props.item.stock }}</text
        >
        <text class="text-xs rating">★ {{ props.item.rating.toFixed(1) }}</text>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.eq-card {
  overflow: hidden;
  transition:
    transform 0.2s ease,
    border-color 0.2s ease;
  &:active {
    transform: scale(0.985);
    border-color: var(--border-strong);
  }
}
.eq-visual {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
}
.eq-ring {
  position: absolute;
  width: 200rpx;
  height: 200rpx;
  border-radius: 50%;
  border: 1rpx solid;
  opacity: 0.6;
  &.inner {
    width: 130rpx;
    height: 130rpx;
  }
}
.eq-glyph {
  position: relative;
  font-size: 64rpx;
  font-weight: 300;
  line-height: 1;
}
.eq-cat {
  position: absolute;
  bottom: 14rpx;
  right: 18rpx;
  font-size: 18rpx;
  opacity: 0.75;
  letter-spacing: 2rpx;
}
.visual-status {
  position: absolute;
  top: 14rpx;
  right: 14rpx;
  transform: scale(0.88);
  transform-origin: top right;
}
.eq-body {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}
.eq-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 260rpx;
}
.eq-desc {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.eq-foot {
  margin-top: 4rpx;
}
.rating {
  color: var(--warning);
}

.layout-row {
  display: flex;
  flex-direction: row;
  padding: 20rpx;
  gap: 24rpx;
  .eq-visual {
    width: 168rpx;
    height: 168rpx;
    border-radius: 22rpx;
  }
  .eq-body {
    flex: 1;
    padding: 8rpx 0;
  }
}
.layout-column {
  display: flex;
  flex-direction: column;
  .eq-visual {
    width: 100%;
    height: 180rpx;
  }
  .eq-body {
    padding: 22rpx;
  }
  .eq-name {
    max-width: 100%;
  }
}
</style>
