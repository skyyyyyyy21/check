<!-- 文件说明：设备列表页：搜索、分类筛选与状态筛选 -->
<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import type { Category, Equipment, EquipmentStatus } from '@/types'
import { api } from '@/api'
import { useTheme } from '@/composables/useTheme'
import { useAuthGuard } from '@/composables/useAuthGuard'
import { useFilterStore } from '@/store/filter'
import { showError } from '@/utils/request'
import NavBar from '@/components/NavBar.vue'
import TabBar from '@/components/TabBar.vue'
import EquipmentCard from '@/components/EquipmentCard.vue'
import EmptyState from '@/components/EmptyState.vue'

const { themeClass } = useTheme()
useAuthGuard()
const filterStore = useFilterStore()

const keyword = ref('')
const activeCategory = ref('all')
const activeStatus = ref<EquipmentStatus | 'all'>('all')
const categories = ref<Category[]>([])
const list = ref<Equipment[]>([])
const loading = ref(true)

const statusOptions: { value: EquipmentStatus | 'all'; label: string }[] = [
  { value: 'all', label: '全部状态' },
  { value: 'available', label: '可借用' },
  { value: 'busy', label: '已借出' },
  { value: 'maintenance', label: '维护中' }
]

let timer: ReturnType<typeof setTimeout> | null = null

async function loadList() {
  loading.value = true
  try {
    list.value = await api.getEquipmentList({
      keyword: keyword.value,
      categoryId: activeCategory.value,
      status: activeStatus.value
    })
  } catch (err) {
    showError(err)
  } finally {
    loading.value = false
  }
}

function handleInput(e: unknown) {
  const inputEvent = e as {
    detail?: { value?: string }
    target?: { value?: string }
  }
  keyword.value = inputEvent.detail?.value ?? inputEvent.target?.value ?? ''
  if (timer) clearTimeout(timer)
  timer = setTimeout(loadList, 250)
}

function clearKeyword() {
  keyword.value = ''
  loadList()
}

function setCategory(id: string) {
  activeCategory.value = id
}

function setStatus(value: EquipmentStatus | 'all') {
  activeStatus.value = value
}

watch([activeCategory, activeStatus], loadList)

onLoad((options) => {
  if (options?.category) activeCategory.value = String(options.category)
})

onShow(() => {
  const preset = filterStore.consumeEquipmentQuery()
  if (preset.keyword !== undefined) keyword.value = preset.keyword
  if (preset.categoryId !== undefined) activeCategory.value = preset.categoryId
  if (preset.status !== undefined) activeStatus.value = preset.status
  loadList()
})

onMounted(async () => {
  try {
    categories.value = await api.getCategories()
  } catch (err) {
    showError(err)
  }
  await loadList()
})
</script>

<template>
  <view class="page page-tab" :class="themeClass">
    <NavBar title="设备列表" :show-back="false" />

    <view class="content page-pad">
      <view class="search glass-card">
        <text class="search-ico">⌕</text>
        <input
          class="search-input"
          :value="keyword"
          placeholder="搜索设备名称、型号或功能"
          placeholder-class="input-placeholder"
          confirm-type="search"
          @input="handleInput"
        />
        <text v-if="keyword" class="clear" @tap="clearKeyword">×</text>
      </view>

      <scroll-view scroll-x class="chips hide-scrollbar">
        <view class="chip-row">
          <view class="chip" :class="{ active: activeCategory === 'all' }" @tap="setCategory('all')"
            >全部分类</view
          >
          <view
            v-for="cat in categories"
            :key="cat.id"
            class="chip"
            :class="{ active: activeCategory === cat.id }"
            @tap="setCategory(cat.id)"
            >{{ cat.name }}</view
          >
        </view>
      </scroll-view>

      <scroll-view scroll-x class="chips status-chips hide-scrollbar">
        <view class="chip-row">
          <view
            v-for="opt in statusOptions"
            :key="opt.value"
            class="chip"
            :class="{ active: activeStatus === opt.value }"
            @tap="setStatus(opt.value)"
            >{{ opt.label }}</view
          >
        </view>
      </scroll-view>

      <view class="result-bar row between">
        <text class="text-sm t-secondary">共 {{ list.length }} 台设备</text>
        <text class="text-xs t-muted">按可用状态排序</text>
      </view>

      <view v-if="list.length" class="grid">
        <EquipmentCard v-for="item in list" :key="item.id" :item="item" layout="column" />
      </view>
      <EmptyState v-else-if="!loading" text="没有匹配的设备，试试其他条件" />
      <view v-else class="grid">
        <view v-for="i in 4" :key="i" class="skeleton glass-card shimmer" />
      </view>
    </view>

    <TabBar :current="1" />
  </view>
</template>

<style lang="scss" scoped>
.content {
  padding-top: 16rpx;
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

.chips {
  margin-top: 24rpx;
  white-space: nowrap;
}
.status-chips {
  margin-top: 16rpx;
}
.chip-row {
  display: flex;
  flex-direction: row;
  gap: 14rpx;
  padding-right: 36rpx;
}

.result-bar {
  margin-top: 36rpx;
  margin-bottom: 24rpx;
}
.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20rpx;
}
.skeleton {
  height: 420rpx;
}
</style>
