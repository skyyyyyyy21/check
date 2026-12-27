<!-- 文件说明：空状态组件 -->
<script setup lang="ts">
const props = withDefaults(defineProps<{ text?: string }>(), { text: '暂无数据' })
</script>

<template>
  <view class="empty col center">
    <view class="empty-mark">◇</view>
    <text class="text-sm t-muted">{{ props.text }}</text>
  </view>
</template>

<style lang="scss" scoped>
.empty {
  padding: 100rpx 0;
  gap: 20rpx;
}
.empty-mark {
  width: 96rpx;
  height: 96rpx;
  border-radius: 32rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 48rpx;
  color: var(--text-3);
  background: var(--surface);
  border: 1rpx solid var(--border);
}
</style>
