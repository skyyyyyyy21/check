<!-- 文件说明：顶部导航栏组件：返回按钮与标题 -->
<script setup lang="ts">
import { onMounted, ref } from 'vue'

const props = withDefaults(defineProps<{ title?: string; showBack?: boolean }>(), {
  title: '',
  showBack: true
})

const statusHeight = ref(20)

onMounted(() => {
  try {
    statusHeight.value = uni.getSystemInfoSync().statusBarHeight || 20
  } catch {
    statusHeight.value = 20
  }
})

function goBack() {
  // H5 直接打开或守卫 reLaunch 后页面栈可能只有一页，navigateBack 会失效，此时退回首页
  const pages = getCurrentPages()
  if (pages.length > 1) {
    uni.navigateBack()
  } else {
    uni.switchTab({ url: '/pages/index/index' })
  }
}
</script>

<template>
  <view class="navbar">
    <view :style="{ height: `${statusHeight}px` }" />
    <view class="navbar-row">
      <view v-if="props.showBack" class="nav-back" @tap="goBack">
        <text class="back-chevron">‹</text>
      </view>
      <view v-else class="nav-slot" />
      <text class="nav-title">{{ props.title }}</text>
      <view class="nav-slot" />
    </view>
  </view>
</template>

<style lang="scss" scoped>
.navbar {
  position: relative;
  z-index: 20;
  background: var(--nav-bg);
  backdrop-filter: blur(30rpx);
  -webkit-backdrop-filter: blur(30rpx);
  border-bottom: 1rpx solid var(--border);
}
.navbar-row {
  height: 96rpx;
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 0 32rpx;
}
.nav-back,
.nav-slot {
  width: 64rpx;
  height: 64rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.nav-back {
  border-radius: 20rpx;
  background: var(--surface);
  border: 1rpx solid var(--border);
  &:active {
    background: var(--surface-2);
  }
}
.back-chevron {
  font-size: 48rpx;
  line-height: 1;
  color: var(--text);
  margin-top: -8rpx;
}
.nav-title {
  flex: 1;
  text-align: center;
  font-size: 32rpx;
  font-weight: 600;
  color: var(--text);
  letter-spacing: 1rpx;
}
</style>
