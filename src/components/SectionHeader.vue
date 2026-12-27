<!-- 文件说明：区块标题组件：标题、副标题与更多入口 -->
<script setup lang="ts">
const props = withDefaults(defineProps<{ title: string; subtitle?: string; more?: string }>(), {
  subtitle: '',
  more: ''
})
const emit = defineEmits<{ (e: 'more'): void }>()
</script>

<template>
  <view class="section-head">
    <view class="col">
      <text class="title-md">{{ props.title }}</text>
      <text v-if="props.subtitle" class="text-xs t-muted subtitle">{{ props.subtitle }}</text>
    </view>
    <view v-if="props.more" class="more" @tap="emit('more')">
      <text class="text-sm t-secondary">{{ props.more }}</text>
      <text class="arrow">›</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.section-head {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
}
.subtitle {
  margin-top: 6rpx;
}
.more {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 4rpx;
  &:active {
    opacity: 0.7;
  }
}
.arrow {
  font-size: 34rpx;
  color: var(--text-3);
  line-height: 1;
}
</style>
