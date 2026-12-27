<!-- 文件说明：管理后台首页：预约审核、通过驳回与审核意见 -->
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import type { Reservation } from '@/types'
import { api } from '@/api'
import { useTheme } from '@/composables/useTheme'
import { useAdminGuard } from '@/composables/useAdminGuard'
import { useAuthStore } from '@/store/auth'
import { formatDate, reservationStatusMap } from '@/utils/format'
import { showError } from '@/utils/request'
import NavBar from '@/components/NavBar.vue'
import StatusTag from '@/components/StatusTag.vue'
import EmptyState from '@/components/EmptyState.vue'

const { themeClass } = useTheme()
useAdminGuard()
const authStore = useAuthStore()

const activeTab = ref('pending')
const list = ref<Reservation[]>([])
const loading = ref(true)
const reviewingId = ref('')
const opinions = reactive<Record<string, string>>({})

const tabs = [
  { value: 'pending', label: '待审核' },
  { value: 'approved', label: '已通过' },
  { value: 'rejected', label: '已驳回' },
  { value: 'all', label: '全部' }
]

const pendingCount = computed(() => list.value.filter((item) => item.status === 'pending').length)
const visibleList = computed(() =>
  activeTab.value === 'all'
    ? list.value
    : list.value.filter((item) => item.status === activeTab.value)
)

async function loadList() {
  loading.value = true
  try {
    list.value = await api.adminReservations('all')
  } catch (err) {
    showError(err)
  } finally {
    loading.value = false
  }
}

function setTab(value: string) {
  activeTab.value = value
}

async function review(item: Reservation, status: 'approved' | 'rejected') {
  const remark = opinions[item.id]?.trim() || ''
  if (status === 'rejected' && !remark) {
    uni.showToast({ title: '驳回必须填写审核意见', icon: 'none' })
    return
  }
  if (status === 'approved' && !remark) {
    opinions[item.id] = '审核通过'
  }

  reviewingId.value = item.id
  try {
    await api.reviewReservation({
      id: item.id,
      status,
      remark: opinions[item.id]?.trim()
    })
    uni.showToast({ title: status === 'approved' ? '已通过审核' : '已驳回', icon: 'success' })
    await loadList()
  } catch (err) {
    showError(err)
  } finally {
    reviewingId.value = ''
  }
}

function goEquipment() {
  uni.navigateTo({ url: '/pages/admin/equipment' })
}

function logout() {
  uni.showModal({
    title: '退出登录',
    content: '确定退出管理后台吗？',
    success: (res) => {
      if (!res.confirm) return
      authStore.signOut()
      uni.reLaunch({ url: '/pages/admin/login' })
    }
  })
}

onShow(() => {
  if (authStore.isAdmin) loadList()
})

onMounted(loadList)
</script>

<template>
  <view class="page" :class="themeClass">
    <NavBar title="管理后台" :show-back="false" />

    <view class="content page-pad">
      <view class="admin-bar glass-card row between">
        <view class="col">
          <text class="title-md">{{ authStore.admin?.name || '实验室管理员' }}</text>
          <text class="text-xs t-muted"
            >管理员账号 · {{ authStore.admin?.username || 'admin' }}</text
          >
        </view>
        <view class="logout-btn" @tap="logout">退出</view>
      </view>

      <view class="summary glass-card row">
        <view class="summary-item col">
          <text class="summary-value">{{ pendingCount }}</text>
          <text class="text-xs t-muted">当前待审核</text>
        </view>
        <view class="summary-divider" />
        <view class="summary-item col">
          <text class="summary-value">{{ list.length }}</text>
          <text class="text-xs t-muted">列表记录</text>
        </view>
        <view class="summary-divider" />
        <view class="summary-item col">
          <text class="summary-value">审核</text>
          <text class="text-xs t-muted">通过 / 驳回</text>
        </view>
      </view>

      <view class="section-head row between">
        <text class="title-md">管理功能</text>
        <text class="text-xs t-muted">设备与预约</text>
      </view>
      <view class="entry glass-card row gap-16" @tap="goEquipment">
        <view class="entry-icon">⌘</view>
        <view class="col grow entry-text">
          <text class="title-sm">设备管理</text>
          <text class="text-xs t-muted">查看、添加与维护全部设备信息</text>
        </view>
        <text class="entry-arrow">›</text>
      </view>

      <scroll-view scroll-x class="tabs hide-scrollbar">
        <view class="tab-row">
          <view
            v-for="tab in tabs"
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

      <view v-if="visibleList.length" class="list">
        <view v-for="item in visibleList" :key="item.id" class="review-card glass-card">
          <view class="row between">
            <text class="title-sm">{{ item.equipmentName }}</text>
            <StatusTag
              :label="reservationStatusMap[item.status].label"
              :tone="reservationStatusMap[item.status].tone"
            />
          </view>

          <text class="text-xs t-muted meta">
            预约人 {{ item.studentId }} · {{ formatDate(item.date) }} · {{ item.startTime }}-{{
              item.endTime
            }}
          </text>
          <text class="text-sm t-secondary purpose">{{ item.purpose }}</text>
          <text class="text-xs t-secondary contact">联系方式：{{ item.contactPhone }}</text>

          <view v-if="item.reviewRemark" class="remark">
            <text class="remark-mark">审核意见</text>
            <text class="text-xs t-secondary">{{ item.reviewRemark }}</text>
          </view>

          <view v-if="item.status === 'pending'" class="review-box">
            <input
              v-model="opinions[item.id]"
              class="opinion-input"
              placeholder="填写审核意见（驳回必填）"
              placeholder-class="input-placeholder"
              :maxlength="100"
            />
            <view class="actions row">
              <view class="reject-btn" @tap="review(item, 'rejected')">
                {{ reviewingId === item.id ? '处理中...' : '驳回' }}
              </view>
              <view class="approve-btn" @tap="review(item, 'approved')">
                {{ reviewingId === item.id ? '处理中...' : '通过' }}
              </view>
            </view>
          </view>
        </view>
      </view>
      <EmptyState v-else-if="!loading" text="该状态下暂无预约" />
      <view v-else class="review-card glass-card shimmer" style="height: 280rpx" />
    </view>
  </view>
</template>

<style lang="scss" scoped>
.content {
  padding-top: 20rpx;
  padding-bottom: 60rpx;
}
.admin-bar {
  padding: 24rpx;
}
.logout-btn {
  padding: 12rpx 22rpx;
  border-radius: 16rpx;
  font-size: 23rpx;
  color: var(--danger);
  border: 1rpx solid rgba(251, 113, 133, 0.32);
  background: rgba(251, 113, 133, 0.08);
}
.summary {
  margin-top: 24rpx;
  padding: 28rpx 0;
}
.summary-item {
  flex: 1;
  align-items: center;
  gap: 8rpx;
}
.summary-value {
  font-size: 36rpx;
  font-weight: 700;
}
.summary-divider {
  width: 1rpx;
  height: 52rpx;
  background: var(--border);
}
.section-head {
  margin-top: 36rpx;
  margin-bottom: 20rpx;
}
.entry {
  padding: 24rpx;
  &:active {
    opacity: 0.8;
  }
}
.entry-icon {
  width: 72rpx;
  height: 72rpx;
  border-radius: 22rpx;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 34rpx;
  color: var(--primary);
  background: var(--primary-soft);
  border: 1rpx solid var(--border);
}
.entry-text {
  gap: 6rpx;
}
.entry-arrow {
  font-size: 40rpx;
  color: var(--text-3);
  line-height: 1;
}
.tabs {
  margin-top: 32rpx;
  white-space: nowrap;
}
.tab-row {
  display: flex;
  flex-direction: row;
  gap: 36rpx;
  padding-right: 36rpx;
}
.tab {
  position: relative;
  padding: 12rpx 0 20rpx;
  font-size: 27rpx;
  color: var(--text-3);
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
}
.list {
  margin-top: 24rpx;
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}
.review-card {
  padding: 24rpx;
}
.meta {
  display: block;
  margin-top: 14rpx;
}
.purpose {
  display: block;
  margin-top: 16rpx;
  line-height: 1.6;
}
.contact {
  display: block;
  margin-top: 10rpx;
}
.remark {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 12rpx;
  margin-top: 16rpx;
  padding: 14rpx 18rpx;
  border-radius: 14rpx;
  background: var(--primary-soft);
}
.remark-mark {
  flex-shrink: 0;
  font-size: 19rpx;
  color: var(--primary);
  padding: 4rpx 10rpx;
  border-radius: 8rpx;
  border: 1rpx solid var(--primary);
}
.review-box {
  margin-top: 20rpx;
  padding-top: 20rpx;
  border-top: 1rpx solid var(--border);
}
.opinion-input {
  width: 100%;
  height: 64rpx;
  font-size: 25rpx;
  color: var(--text);
  background: var(--surface);
  border: 1rpx solid var(--border);
  border-radius: 16rpx;
  padding: 0 18rpx;
}
.input-placeholder {
  color: var(--text-3);
}
.actions {
  margin-top: 16rpx;
  justify-content: flex-end;
  gap: 16rpx;
}
.reject-btn,
.approve-btn {
  padding: 12rpx 28rpx;
  border-radius: 16rpx;
  font-size: 24rpx;
}
.reject-btn {
  color: var(--danger);
  background: rgba(251, 113, 133, 0.1);
  border: 1rpx solid rgba(251, 113, 133, 0.32);
}
.approve-btn {
  color: #fff;
  background: linear-gradient(135deg, var(--primary), var(--primary-deep));
}
</style>
