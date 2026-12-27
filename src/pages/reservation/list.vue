<!-- 文件说明：我的预约页：按状态查询与取消预约 -->
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import type { Reservation } from '@/types'
import { api } from '@/api'
import { useTheme } from '@/composables/useTheme'
import { useAuthGuard } from '@/composables/useAuthGuard'
import { useAuthStore } from '@/store/auth'
import { useReservationStore } from '@/store/reservation'
import { useFilterStore } from '@/store/filter'
import { formatDate, reservationStatusMap, reservationTabs } from '@/utils/format'
import { showError } from '@/utils/request'
import NavBar from '@/components/NavBar.vue'
import TabBar from '@/components/TabBar.vue'
import StatusTag from '@/components/StatusTag.vue'
import EmptyState from '@/components/EmptyState.vue'

const { themeClass } = useTheme()
useAuthGuard()
const authStore = useAuthStore()
const store = useReservationStore()
const filterStore = useFilterStore()
const activeTab = ref<string>('all')
const loading = ref(true)

async function loadList() {
  loading.value = true
  try {
    store.setList(await api.getReservationList(activeTab.value, authStore.studentId))
  } catch (err) {
    showError(err)
  } finally {
    loading.value = false
  }
}

function setTab(value: string) {
  activeTab.value = value
  loadList()
}

function cancel(item: Reservation) {
  uni.showModal({
    title: '取消预约',
    content: `确定取消「${item.equipmentName}」的预约吗？`,
    confirmText: '确认取消',
    success: async (res) => {
      if (!res.confirm) return
      try {
        await api.cancelReservation(item.id)
        store.updateStatus(item.id, 'cancelled')
        uni.showToast({ title: '已取消预约', icon: 'success' })
        await loadList()
      } catch (err) {
        showError(err)
      }
    }
  })
}

function goEquipment() {
  uni.switchTab({ url: '/pages/equipment/list' })
}

onShow(() => {
  activeTab.value = filterStore.consumeReservationTab()
  loadList()
})

onPullDownRefresh(async () => {
  await loadList()
  uni.stopPullDownRefresh()
})

onMounted(loadList)
</script>

<template>
  <view class="page page-tab" :class="themeClass">
    <NavBar title="我的预约" :show-back="false" />

    <view class="content page-pad">
      <scroll-view scroll-x class="tabs hide-scrollbar">
        <view class="tab-row">
          <view
            v-for="tab in reservationTabs"
            :key="tab.value"
            class="tab"
            :class="{ active: activeTab === tab.value }"
            @tap="setTab(tab.value)"
          >
            <text>{{ tab.label }}</text>
            <view v-if="activeTab === tab.value" class="tab-line" />
          </view>
        </view>
      </scroll-view>

      <view class="summary-bar row between">
        <text class="text-sm t-secondary">{{ store.list.length }} 条预约记录</text>
        <text class="text-xs t-muted">数据实时同步</text>
      </view>

      <view v-if="store.list.length" class="list">
        <view v-for="item in store.list" :key="item.id" class="res-card glass-card">
          <view class="res-head row between">
            <view class="row gap-12 head-left">
              <view
                class="res-icon"
                :style="{ color: item.equipmentAccent, background: `${item.equipmentAccent}1f` }"
                >{{ item.equipmentGlyph }}</view
              >
              <text class="title-sm">{{ item.equipmentName }}</text>
            </view>
            <StatusTag
              :label="reservationStatusMap[item.status].label"
              :tone="reservationStatusMap[item.status].tone"
            />
          </view>

          <view class="res-time row gap-16">
            <view class="time-cell">
              <text class="text-xs t-muted">借用日期</text>
              <text class="time-value">{{ formatDate(item.date) }}</text>
            </view>
            <view class="time-divider" />
            <view class="time-cell">
              <text class="text-xs t-muted">借用时段</text>
              <text class="time-value">{{ item.startTime }} - {{ item.endTime }}</text>
            </view>
          </view>

          <view class="res-purpose">
            <text class="text-xs t-muted">用途</text>
            <text class="text-sm t-secondary purpose-text">{{ item.purpose }}</text>
          </view>

          <view class="res-purpose contact-row">
            <text class="text-xs t-muted">联系方式</text>
            <text class="text-sm t-secondary">{{ item.contactPhone }}</text>
          </view>

          <view v-if="item.reviewRemark" class="remark">
            <text class="remark-mark">审核</text>
            <text class="text-xs t-secondary">{{ item.reviewRemark }}</text>
          </view>

          <view v-if="item.remark" class="remark">
            <text class="remark-mark">备注</text>
            <text class="text-xs t-secondary">{{ item.remark }}</text>
          </view>

          <view class="res-foot row between">
            <text class="text-xs t-muted">提交于 {{ item.createdAt }}</text>
            <view v-if="item.status === 'pending'" class="cancel-btn" @tap="cancel(item)"
              >取消预约</view
            >
          </view>
        </view>
      </view>

      <EmptyState v-else-if="!loading" text="该状态下暂无预约记录" />
      <view v-else class="list">
        <view v-for="i in 3" :key="i" class="res-card glass-card shimmer" style="height: 320rpx" />
      </view>
    </view>

    <view class="fab" @tap="goEquipment">
      <text class="fab-plus">+</text>
    </view>

    <TabBar :current="2" />
  </view>
</template>

<style lang="scss" scoped>
.content {
  padding-top: 8rpx;
}
.tabs {
  white-space: nowrap;
}
.tab-row {
  display: flex;
  flex-direction: row;
  gap: 40rpx;
  padding-right: 36rpx;
}
.tab {
  position: relative;
  padding: 16rpx 0 22rpx;
  font-size: 27rpx;
  color: var(--text-3);
  transition: color 0.2s ease;
  &.active {
    color: var(--primary);
    font-weight: 600;
  }
}
.tab-line {
  position: absolute;
  bottom: 8rpx;
  left: 50%;
  transform: translateX(-50%);
  width: 36rpx;
  height: 5rpx;
  border-radius: 4rpx;
  background: var(--primary);
  box-shadow: 0 0 12rpx var(--primary);
}
.summary-bar {
  margin: 28rpx 0 24rpx;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}
.res-card {
  padding: 28rpx;
}
.head-left {
  min-width: 0;
}
.res-icon {
  width: 56rpx;
  height: 56rpx;
  border-radius: 18rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  flex-shrink: 0;
}
.res-time {
  margin-top: 26rpx;
  padding: 20rpx 24rpx;
  border-radius: 20rpx;
  background: var(--surface);
  border: 1rpx solid var(--border);
}
.time-cell {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}
.time-value {
  font-size: 26rpx;
  font-weight: 600;
}
.time-divider {
  width: 1rpx;
  align-self: stretch;
  background: var(--border);
}
.res-purpose {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  margin-top: 24rpx;
}
.purpose-text {
  line-height: 1.6;
}
.contact-row {
  margin-top: 12rpx;
}
.remark {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 12rpx;
  margin-top: 16rpx;
  padding: 16rpx 20rpx;
  border-radius: 16rpx;
  background: var(--primary-soft);
}
.remark-mark {
  font-size: 19rpx;
  color: var(--primary);
  padding: 4rpx 10rpx;
  border-radius: 8rpx;
  border: 1rpx solid var(--primary);
  flex-shrink: 0;
}
.res-foot {
  margin-top: 24rpx;
  padding-top: 20rpx;
  border-top: 1rpx solid var(--border);
}
.cancel-btn {
  padding: 10rpx 22rpx;
  border-radius: 16rpx;
  font-size: 22rpx;
  color: var(--danger);
  border: 1rpx solid rgba(251, 113, 133, 0.35);
  background: rgba(251, 113, 133, 0.08);
}

.fab {
  position: fixed;
  right: 36rpx;
  bottom: calc(150rpx + env(safe-area-inset-bottom));
  width: 96rpx;
  height: 96rpx;
  border-radius: 32rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--primary), var(--accent));
  box-shadow: 0 16rpx 40rpx rgba(59, 91, 219, 0.4);
  z-index: 800;
  &:active {
    transform: scale(0.94);
  }
}
.fab-plus {
  font-size: 56rpx;
  color: #fff;
  line-height: 1;
  margin-top: -6rpx;
}
</style>
