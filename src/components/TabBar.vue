<!-- 文件说明：底部导航栏组件：纯 CSS 图标，无图片依赖 -->
<script setup lang="ts">
const props = withDefaults(defineProps<{ current: number }>(), { current: 0 })

const tabs = [
  { key: 'home', label: '首页', path: 'pages/index/index' },
  { key: 'equip', label: '设备', path: 'pages/equipment/list' },
  { key: 'book', label: '预约', path: 'pages/reservation/list' },
  { key: 'user', label: '我的', path: 'pages/profile/index' }
]

function go(index: number) {
  if (index === props.current) return
  uni.switchTab({ url: `/${tabs[index].path}` })
}
</script>

<template>
  <view class="tabbar">
    <view
      v-for="(item, index) in tabs"
      :key="item.key"
      class="tab-item"
      :class="{ active: current === index }"
      @tap="go(index)"
    >
      <view class="tab-icon" :class="`ico-${item.key}`">
        <template v-if="item.key === 'home'">
          <view class="ico-roof" />
          <view class="ico-house" />
        </template>
        <template v-else-if="item.key === 'equip'">
          <view class="ico-cell" />
          <view class="ico-cell" />
          <view class="ico-cell" />
          <view class="ico-cell" />
        </template>
        <template v-else-if="item.key === 'book'">
          <view class="ico-cal-top" />
          <view class="ico-cal-body" />
        </template>
        <template v-else>
          <view class="ico-head" />
          <view class="ico-shoulder" />
        </template>
      </view>
      <text class="tab-label">{{ item.label }}</text>
      <view v-if="current === index" class="tab-dot" />
    </view>
  </view>
</template>

<style lang="scss" scoped>
.tabbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: calc(112rpx + env(safe-area-inset-bottom));
  padding-bottom: env(safe-area-inset-bottom);
  display: flex;
  flex-direction: row;
  align-items: stretch;
  background: var(--nav-bg);
  backdrop-filter: blur(36rpx);
  -webkit-backdrop-filter: blur(36rpx);
  z-index: 900;
}
.tab-item {
  flex: 1;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6rpx;
  color: var(--text-3);
  transition: color 0.2s ease;
  &.active {
    color: var(--primary);
  }
}
.tab-icon {
  position: relative;
  width: 44rpx;
  height: 44rpx;
}
.tab-label {
  font-size: 21rpx;
  letter-spacing: 1rpx;
}
.tab-dot {
  position: absolute;
  bottom: 12rpx;
  width: 6rpx;
  height: 6rpx;
  border-radius: 50%;
  background: var(--primary);
  box-shadow: 0 0 12rpx var(--primary);
}

/* 首页 */
.ico-roof {
  position: absolute;
  top: 4rpx;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 22rpx solid transparent;
  border-right: 22rpx solid transparent;
  border-bottom: 16rpx solid currentColor;
}
.ico-house {
  position: absolute;
  bottom: 4rpx;
  left: 50%;
  transform: translateX(-50%);
  width: 34rpx;
  height: 22rpx;
  border: 3rpx solid currentColor;
  border-top: none;
  border-radius: 0 0 6rpx 6rpx;
}
/* 设备 */
.ico-equip {
  display: grid;
  grid-template-columns: 17rpx 17rpx;
  grid-template-rows: 17rpx 17rpx;
  gap: 6rpx;
  place-content: center;
}
.ico-cell {
  width: 17rpx;
  height: 17rpx;
  border: 3rpx solid currentColor;
  border-radius: 5rpx;
}
/* 预约 */
.ico-cal-top {
  position: absolute;
  top: 6rpx;
  left: 9rpx;
  right: 9rpx;
  height: 10rpx;
  border-left: 3rpx solid currentColor;
  border-right: 3rpx solid currentColor;
}
.ico-cal-body {
  position: absolute;
  bottom: 3rpx;
  left: 3rpx;
  right: 3rpx;
  height: 28rpx;
  border: 3rpx solid currentColor;
  border-radius: 6rpx;
}
/* 我的 */
.ico-head {
  position: absolute;
  top: 4rpx;
  left: 50%;
  transform: translateX(-50%);
  width: 14rpx;
  height: 14rpx;
  border: 3rpx solid currentColor;
  border-radius: 50%;
}
.ico-shoulder {
  position: absolute;
  bottom: 3rpx;
  left: 50%;
  transform: translateX(-50%);
  width: 32rpx;
  height: 18rpx;
  border: 3rpx solid currentColor;
  border-radius: 16rpx 16rpx 4rpx 4rpx;
}
</style>
