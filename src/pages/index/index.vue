<!-- 文件说明：首页：设备概览、分类入口、热门设备与最近预约 -->
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import type { Category, Equipment, Reservation } from '@/types'
import { api } from '@/api'
import { useTheme } from '@/composables/useTheme'
import { useAuthStore } from '@/store/auth'
import { useUserStore } from '@/store/user'
import { useReservationStore } from '@/store/reservation'
import { useFilterStore } from '@/store/filter'
import { formatDate, reservationStatusMap } from '@/utils/format'
import { showError } from '@/utils/request'
import TabBar from '@/components/TabBar.vue'
import SectionHeader from '@/components/SectionHeader.vue'
import EquipmentCard from '@/components/EquipmentCard.vue'
import StatusTag from '@/components/StatusTag.vue'

const { themeClass } = useTheme()
const authStore = useAuthStore()
const userStore = useUserStore()
const reservationStore = useReservationStore()
const filterStore = useFilterStore()

const categories = ref<Category[]>([])
const equipment = ref<Equipment[]>([])
const statusHeight = ref(20)
const loading = ref(true)

const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 6) return '夜深了'
  if (h < 11) return '早上好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
})

const userName = computed(() => userStore.profile?.name || '同学')
const availableCount = computed(
  () => equipment.value.filter((item) => item.status === 'available').length
)
const hotEquipment = computed(() =>
  equipment.value.filter((item) => item.status === 'available').slice(0, 3)
)
const latestReservation = computed(() => reservationStore.list[0] || null)
const latestStatus = computed(() => {
  const item = latestReservation.value
  return item ? reservationStatusMap[item.status] : null
})

function categoryCount(id: string) {
  return equipment.value.filter((item) => item.categoryId === id).length
}

async function loadData() {
  loading.value = true
  try {
    const [catList, eqList, resList, profile] = await Promise.all([
      api.getCategories(),
      api.getEquipmentList(),
      api.getReservationList('all', authStore.studentId),
      api.getProfile(authStore.studentId)
    ])
    categories.value = catList
    equipment.value = eqList
    reservationStore.setList(resList)
    userStore.setProfile(profile)
  } catch (err) {
    showError(err)
  } finally {
    loading.value = false
  }
}

function goCategory(id: string) {
  const category = categories.value.find((item) => item.id === id)
  filterStore.setEquipmentQuery({
    keyword: category?.name || '',
    categoryId: id,
    status: 'all'
  })
  uni.switchTab({ url: '/pages/equipment/list' })
}

function goEquipment() {
  filterStore.setEquipmentQuery({ keyword: '', categoryId: 'all', status: 'all' })
  uni.switchTab({ url: '/pages/equipment/list' })
}

function goAvailable() {
  filterStore.setEquipmentQuery({ keyword: '', categoryId: 'all', status: 'available' })
  uni.switchTab({ url: '/pages/equipment/list' })
}

function goReservations(status = 'all') {
  filterStore.setReservationTab(status)
  uni.switchTab({ url: '/pages/reservation/list' })
}

function goProfile() {
  uni.switchTab({ url: '/pages/profile/index' })
}

function goDetail(item: Reservation) {
  uni.navigateTo({ url: `/pages/equipment/detail?id=${item.equipmentId}` })
}

onPullDownRefresh(async () => {
  await loadData()
  uni.stopPullDownRefresh()
})

onMounted(() => {
  try {
    statusHeight.value = uni.getSystemInfoSync().statusBarHeight || 20
  } catch {
    statusHeight.value = 20
  }
})

// 每次显示首页都刷新数据，点击 TabBar 首页时无需登录即可看到最新内容
onShow(() => {
  loadData()
})
</script>

<template>
  <view class="page page-tab" :class="themeClass">
    <!-- Hero -->
    <view class="hero">
      <view :style="{ height: `${statusHeight}px` }" />
      <view class="hero-inner page-pad">
        <view class="hero-head row between">
          <view class="col">
            <text class="text-sm t-secondary">{{ greeting }}，{{ userName }}</text>
            <text class="title-xl hero-title">探索实验设备</text>
          </view>
          <view class="avatar" @tap="goProfile">{{ userStore.profile?.avatarText || '学' }}</view>
        </view>

        <view class="search" @tap="goEquipment">
          <text class="search-ico">⌕</text>
          <text class="text-sm t-muted">搜索设备名称、型号或实验方向</text>
          <view class="search-key">⌘ K</view>
        </view>

        <view class="stats row">
          <view class="stat" @tap="goAvailable">
            <text class="stat-value">{{ availableCount }}</text>
            <text class="stat-label">当前可借</text>
          </view>
          <view class="stat-divider" />
          <view class="stat" @tap="goReservations('all')">
            <text class="stat-value">{{ reservationStore.list.length }}</text>
            <text class="stat-label">我的预约</text>
          </view>
          <view class="stat-divider" />
          <view class="stat" @tap="goReservations('returned')">
            <text class="stat-value">{{ userStore.profile?.borrowCount || 0 }}</text>
            <text class="stat-label">累计借用</text>
          </view>
        </view>
      </view>
      <view class="hero-glow" />
    </view>

    <!-- 分类 -->
    <view class="section page-pad">
      <SectionHeader title="设备分类" subtitle="按实验方向快速查找" />
      <view class="cat-grid">
        <view
          v-for="cat in categories"
          :key="cat.id"
          class="cat-item glass-card"
          @tap="goCategory(cat.id)"
        >
          <view
            class="cat-glyph"
            :style="{
              color: cat.accent,
              background: `${cat.accent}26`,
              borderColor: `${cat.accent}4d`
            }"
            >{{ cat.glyph }}</view
          >
          <text class="cat-name">{{ cat.name }}</text>
          <text class="cat-count text-xs t-muted">{{ categoryCount(cat.id) }} 台设备</text>
        </view>
      </view>
    </view>

    <!-- 热门设备 -->
    <view class="section page-pad">
      <SectionHeader
        title="热门设备"
        subtitle="实验室高频借用"
        more="查看全部"
        @more="goEquipment"
      />
      <view class="hot-list">
        <EquipmentCard v-for="item in hotEquipment" :key="item.id" :item="item" layout="row" />
        <view v-if="!loading && hotEquipment.length === 0" class="tip text-sm t-muted"
          >暂无可借用设备</view
        >
      </view>
    </view>

    <!-- 最近预约 -->
    <view class="section page-pad last-section">
      <SectionHeader title="最近预约" more="全部记录" @more="goReservations" />
      <view v-if="latestReservation" class="recent glass-card" @tap="goDetail(latestReservation)">
        <view
          class="recent-icon"
          :style="{
            color: latestReservation.equipmentAccent,
            background: `${latestReservation.equipmentAccent}1f`
          }"
        >
          {{ latestReservation.equipmentGlyph }}
        </view>
        <view class="col grow recent-body">
          <view class="row between">
            <text class="title-sm">{{ latestReservation.equipmentName }}</text>
            <StatusTag :label="latestStatus?.label || ''" :tone="latestStatus?.tone || 'muted'" />
          </view>
          <text class="text-xs t-muted"
            >{{ formatDate(latestReservation.date) }} · {{ latestReservation.startTime }} -
            {{ latestReservation.endTime }}</text
          >
        </view>
        <text class="arrow">›</text>
      </view>
      <view v-else class="recent glass-card empty-recent">
        <text class="text-sm t-muted">还没有预约记录，去挑选设备吧</text>
      </view>
    </view>

    <TabBar :current="0" />
  </view>
</template>

<style lang="scss" scoped>
.hero {
  position: relative;
  overflow: hidden;
  padding-bottom: 36rpx;
  background: linear-gradient(180deg, var(--primary-soft) 0%, transparent 100%);
  border-bottom: 1rpx solid var(--border);
}
.hero-inner {
  position: relative;
  z-index: 2;
  padding-top: 32rpx;
}
.hero-head {
  margin-bottom: 36rpx;
}
.hero-title {
  margin-top: 8rpx;
  display: block;
}
.avatar {
  width: 88rpx;
  height: 88rpx;
  border-radius: 28rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36rpx;
  font-weight: 600;
  color: #fff;
  background: linear-gradient(135deg, var(--primary), var(--accent));
  box-shadow: 0 12rpx 30rpx rgba(59, 91, 219, 0.32);
  &:active {
    transform: scale(0.95);
  }
}
.search {
  height: 92rpx;
  border-radius: 26rpx;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 18rpx;
  padding: 0 26rpx;
  background: var(--surface);
  border: 1rpx solid var(--border);
  backdrop-filter: blur(20rpx);
}
.search-ico {
  font-size: 42rpx;
  color: var(--primary);
  line-height: 1;
}
.search-key {
  margin-left: auto;
  font-size: 20rpx;
  color: var(--text-3);
  padding: 6rpx 12rpx;
  border-radius: 10rpx;
  border: 1rpx solid var(--border);
}
.stats {
  margin-top: 36rpx;
  padding: 24rpx 0;
  border-radius: 26rpx;
  background: var(--surface);
  border: 1rpx solid var(--border);
}
.stat {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4rpx;
  transition: opacity 0.2s ease;
  &:active {
    opacity: 0.6;
  }
}
.stat-value {
  font-size: 40rpx;
  font-weight: 700;
  color: var(--text);
}
.stat-label {
  font-size: 21rpx;
  color: var(--text-3);
}
.stat-divider {
  width: 1rpx;
  height: 48rpx;
  background: var(--border);
}
.hero-glow {
  position: absolute;
  top: -120rpx;
  right: -80rpx;
  width: 380rpx;
  height: 380rpx;
  border-radius: 50%;
  background: radial-gradient(circle, var(--primary-soft), transparent 70%);
  pointer-events: none;
}

.section {
  margin-top: 48rpx;
}
.last-section {
  margin-bottom: 40rpx;
}
.cat-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16rpx;
}
.cat-item {
  height: 190rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  transition: transform 0.2s ease;
  &:active {
    transform: translateY(-4rpx);
  }
}
.cat-glyph {
  width: 68rpx;
  height: 68rpx;
  border-radius: 22rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36rpx;
  border: 1rpx solid;
}
.cat-name {
  font-size: 24rpx;
  font-weight: 600;
}
.cat-count {
  font-size: 18rpx;
}

.hot-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}
.tip {
  padding: 40rpx 0;
  text-align: center;
}

.recent {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 20rpx;
  padding: 24rpx;
}
.recent-icon {
  width: 84rpx;
  height: 84rpx;
  border-radius: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40rpx;
  flex-shrink: 0;
}
.recent-body {
  min-width: 0;
  gap: 8rpx;
}
.arrow {
  font-size: 40rpx;
  color: var(--text-3);
}
.empty-recent {
  justify-content: center;
  padding: 48rpx 24rpx;
}
</style>
