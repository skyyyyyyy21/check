<!-- 文件说明：设备管理页：设备概览、搜索筛选、详情/编辑/删除与添加入口 -->
<script setup lang="ts">
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import type { Equipment, EquipmentStatus } from '@/types'
import { api } from '@/api'
import { useTheme } from '@/composables/useTheme'
import { useAdminGuard } from '@/composables/useAdminGuard'
import { equipmentStatusMap } from '@/utils/format'
import { showError } from '@/utils/request'
import NavBar from '@/components/NavBar.vue'
import StatusTag from '@/components/StatusTag.vue'
import EmptyState from '@/components/EmptyState.vue'

const { themeClass } = useTheme()
useAdminGuard()

const keyword = ref('')
const activeStatus = ref<EquipmentStatus | 'all'>('all')
const list = ref<Equipment[]>([])
const loading = ref(true)
const deletingId = ref('')

const statusTabs: { value: EquipmentStatus | 'all'; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'available', label: '可借用' },
  { value: 'busy', label: '已借出' },
  { value: 'maintenance', label: '维护中' }
]

const summary = computed(() => ({
  total: list.value.length,
  available: list.value.filter((item) => item.status === 'available').length,
  maintenance: list.value.filter((item) => item.status === 'maintenance').length
}))

const visibleList = computed(() => {
  const key = keyword.value.trim().toLowerCase()
  return list.value.filter((item) => {
    const matchStatus = activeStatus.value === 'all' || item.status === activeStatus.value
    const matchKeyword =
      !key ||
      item.name.toLowerCase().includes(key) ||
      item.model.toLowerCase().includes(key) ||
      item.categoryName.toLowerCase().includes(key) ||
      item.location.toLowerCase().includes(key)
    return matchStatus && matchKeyword
  })
})

function visualStyle(item: Equipment) {
  return {
    background: `linear-gradient(140deg, ${item.accent}3d 0%, ${item.accent}12 100%)`,
    borderColor: `${item.accent}30`
  }
}

function glyphColor(item: Equipment) {
  return { color: item.accent }
}

async function loadList() {
  loading.value = true
  try {
    list.value = await api.adminEquipmentList()
  } catch (err) {
    showError(err)
  } finally {
    loading.value = false
  }
}

function handleInput(e: unknown) {
  const inputEvent = e as { detail?: { value?: string }; target?: { value?: string } }
  keyword.value = inputEvent.detail?.value ?? inputEvent.target?.value ?? ''
}

function clearKeyword() {
  keyword.value = ''
}

function setStatus(value: EquipmentStatus | 'all') {
  activeStatus.value = value
}

function goDetail(item: Equipment) {
  uni.navigateTo({ url: `/pages/admin/equipment-detail?id=${item.id}` })
}

function goEdit(item: Equipment) {
  uni.navigateTo({ url: `/pages/admin/equipment-form?id=${item.id}` })
}

function goCreate() {
  uni.navigateTo({ url: '/pages/admin/equipment-form' })
}

function remove(item: Equipment) {
  uni.showModal({
    title: '删除设备',
    content: `确定删除「${item.name}」吗？删除后不可恢复。`,
    confirmColor: '#fb7185',
    success: async (res) => {
      if (!res.confirm) return
      deletingId.value = item.id
      try {
        await api.adminDeleteEquipment(item.id)
        uni.showToast({ title: '设备已删除', icon: 'success' })
        await loadList()
      } catch (err) {
        showError(err)
      } finally {
        deletingId.value = ''
      }
    }
  })
}

onShow(loadList)
</script>

<template>
  <view class="page" :class="themeClass">
    <NavBar title="设备管理" />

    <view class="content page-pad">
      <!-- 设备概览 -->
      <view class="summary glass-card row">
        <view class="summary-item col">
          <text class="summary-value">{{ summary.total }}</text>
          <text class="text-xs t-muted">设备总数</text>
        </view>
        <view class="summary-divider" />
        <view class="summary-item col">
          <text class="summary-value primary">{{ summary.available }}</text>
          <text class="text-xs t-muted">可借用</text>
        </view>
        <view class="summary-divider" />
        <view class="summary-item col">
          <text class="summary-value warning">{{ summary.maintenance }}</text>
          <text class="text-xs t-muted">维护中</text>
        </view>
      </view>

      <view class="section-head row between">
        <text class="title-md">设备清单</text>
        <text class="text-xs t-muted">增删改查 · 统一管理</text>
      </view>

      <!-- 搜索 -->
      <view class="search glass-card">
        <text class="search-ico">⌕</text>
        <input
          class="search-input"
          :value="keyword"
          placeholder="搜索名称、型号、分类或位置"
          placeholder-class="input-placeholder"
          confirm-type="search"
          @input="handleInput"
        />
        <text v-if="keyword" class="clear" @tap="clearKeyword">×</text>
      </view>

      <!-- 状态筛选 -->
      <scroll-view scroll-x class="tabs hide-scrollbar">
        <view class="tab-row">
          <view
            v-for="tab in statusTabs"
            :key="tab.value"
            class="tab"
            :class="{ active: activeStatus === tab.value }"
            @tap="setStatus(tab.value)"
          >
            <text>{{ tab.label }}</text>
            <view v-if="activeStatus === tab.value" class="tab-line" />
          </view>
        </view>
      </scroll-view>

      <view class="result-bar row between">
        <text class="text-sm t-secondary">共 {{ visibleList.length }} 台设备</text>
        <text class="text-xs t-muted">新增设备置顶</text>
      </view>

      <!-- 设备卡片 -->
      <view v-if="visibleList.length" class="list">
        <view v-for="item in visibleList" :key="item.id" class="eq-card glass-card">
          <view class="card-head row between">
            <view class="head-left row gap-16">
              <view class="glyph-box" :style="visualStyle(item)">
                <text class="glyph" :style="glyphColor(item)">{{ item.glyph }}</text>
              </view>
              <view class="col head-text">
                <text class="title-sm">{{ item.name }}</text>
                <text class="text-xs t-muted">{{ item.model }} · {{ item.id }}</text>
              </view>
            </view>
            <StatusTag
              :label="equipmentStatusMap[item.status].label"
              :tone="equipmentStatusMap[item.status].tone"
            />
          </view>

          <view class="meta-grid">
            <view class="meta-item col">
              <text class="text-xs t-muted">所属分类</text>
              <text class="text-sm">{{ item.categoryName }}</text>
            </view>
            <view class="meta-item col">
              <text class="text-xs t-muted">存放位置</text>
              <text class="text-sm">{{ item.location }}</text>
            </view>
            <view class="meta-item col">
              <text class="text-xs t-muted">设备总数</text>
              <text class="text-sm">{{ item.stock }} 台</text>
            </view>
            <view class="meta-item col">
              <text class="text-xs t-muted">当前可借</text>
              <text class="text-sm t-primary-color">{{ item.available }} 台</text>
            </view>
          </view>

          <view class="card-foot row">
            <view class="op detail" @tap="goDetail(item)">查看详情</view>
            <view class="op edit" @tap="goEdit(item)">编辑</view>
            <view class="op delete" @tap="remove(item)">
              {{ deletingId === item.id ? '删除中...' : '删除' }}
            </view>
          </view>
        </view>
      </view>
      <EmptyState v-else-if="!loading" text="没有匹配的设备，试试其他条件" />
      <view v-else class="skeleton glass-card shimmer" />
    </view>

    <!-- 悬浮添加入口 -->
    <view class="fab" @tap="goCreate">
      <text class="fab-plus">+</text>
      <text class="fab-text">添加设备</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.content {
  padding-top: 20rpx;
  padding-bottom: 200rpx;
}
.summary {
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
.summary-value.primary {
  color: var(--success);
}
.summary-value.warning {
  color: var(--warning);
}
.summary-divider {
  width: 1rpx;
  height: 52rpx;
  background: var(--border);
}
.section-head {
  margin-top: 40rpx;
  margin-bottom: 20rpx;
}
.search {
  height: 92rpx;
  border-radius: 26rpx;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 16rpx;
  padding: 0 26rpx;
}
.search-ico {
  font-size: 42rpx;
  color: var(--primary);
  line-height: 1;
}
.search-input {
  flex: 1;
  font-size: 27rpx;
  color: var(--text);
  height: 92rpx;
  background: transparent;
  border: none;
  outline: none;
}
.input-placeholder {
  color: var(--text-3);
}
.clear {
  font-size: 40rpx;
  color: var(--text-3);
  padding: 0 8rpx;
}
.tabs {
  margin-top: 24rpx;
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
.result-bar {
  margin-top: 20rpx;
  margin-bottom: 24rpx;
}
.list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}
.eq-card {
  padding: 24rpx;
}
.card-head {
  align-items: flex-start;
}
.head-left {
  min-width: 0;
}
.head-text {
  gap: 6rpx;
  min-width: 0;
}
.glyph-box {
  width: 84rpx;
  height: 84rpx;
  border-radius: 22rpx;
  border: 1rpx solid;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.glyph {
  font-size: 42rpx;
  font-weight: 300;
  line-height: 1;
}
.meta-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20rpx 16rpx;
  margin-top: 24rpx;
  padding: 24rpx;
  border-radius: 22rpx;
  background: var(--surface);
  border: 1rpx solid var(--border);
}
.meta-item {
  gap: 6rpx;
}
.card-foot {
  justify-content: flex-end;
  gap: 16rpx;
  margin-top: 20rpx;
  padding-top: 20rpx;
  border-top: 1rpx solid var(--border);
}
.op {
  min-width: 116rpx;
  padding: 12rpx 20rpx;
  border-radius: 16rpx;
  font-size: 23rpx;
  text-align: center;
  &:active {
    opacity: 0.75;
  }
}
.op.detail {
  color: var(--text-2);
  background: var(--surface);
  border: 1rpx solid var(--border-strong);
}
.op.edit {
  color: var(--primary);
  background: var(--primary-soft);
  border: 1rpx solid rgba(109, 140, 255, 0.36);
}
.op.delete {
  color: var(--danger);
  background: rgba(251, 113, 133, 0.08);
  border: 1rpx solid rgba(251, 113, 133, 0.3);
}
.skeleton {
  height: 320rpx;
}
.fab {
  position: fixed;
  right: 36rpx;
  bottom: calc(48rpx + env(safe-area-inset-bottom));
  z-index: 800;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10rpx;
  padding: 20rpx 32rpx;
  border-radius: 999rpx;
  background: linear-gradient(135deg, var(--primary), var(--primary-deep));
  box-shadow: 0 16rpx 36rpx rgba(59, 91, 219, 0.4);
  &:active {
    transform: scale(0.97);
    opacity: 0.9;
  }
}
.fab-plus {
  font-size: 36rpx;
  line-height: 1;
  color: #fff;
}
.fab-text {
  font-size: 27rpx;
  font-weight: 600;
  color: #fff;
}
</style>
