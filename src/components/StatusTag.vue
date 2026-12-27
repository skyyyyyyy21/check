<!-- 文件说明：状态标签组件：按状态显示颜色与文字 -->
<script setup lang="ts">
const props = withDefaults(defineProps<{ label: string; tone?: string }>(), { tone: 'muted' })
</script>

<template>
  <view class="status-tag" :class="`tone-${props.tone}`">
    <view class="tag-dot" />
    <text>{{ props.label }}</text>
  </view>
</template>

<style lang="scss" scoped>
.status-tag {
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  gap: 8rpx;
  padding: 6rpx 16rpx;
  border-radius: 999rpx;
  font-size: 21rpx;
  border: 1rpx solid transparent;
  white-space: nowrap;
}
.tag-dot {
  width: 8rpx;
  height: 8rpx;
  border-radius: 50%;
  background: currentColor;
}
.tone-success {
  color: var(--success);
  background: rgba(52, 211, 153, 0.12);
  border-color: rgba(52, 211, 153, 0.24);
}
.tone-warning {
  color: var(--warning);
  background: rgba(251, 191, 36, 0.12);
  border-color: rgba(251, 191, 36, 0.24);
}
.tone-danger {
  color: var(--danger);
  background: rgba(251, 113, 133, 0.12);
  border-color: rgba(251, 113, 133, 0.24);
}
.tone-muted {
  color: var(--text-3);
  background: var(--surface);
  border-color: var(--border);
}
</style>
