<!-- 文件说明：设备表单页：新增与编辑设备信息，含校验、规格与标签录入 -->
<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import type {
  Category,
  Equipment,
  EquipmentSavePayload,
  EquipmentSpec,
  EquipmentStatus
} from '@/types'
import { api } from '@/api'
import { useTheme } from '@/composables/useTheme'
import { useAdminGuard } from '@/composables/useAdminGuard'
import { showError } from '@/utils/request'
import NavBar from '@/components/NavBar.vue'
import SectionHeader from '@/components/SectionHeader.vue'

const { themeClass } = useTheme()
useAdminGuard()

const isEdit = ref(false)
const editId = ref('')
const submitting = ref(false)
const categories = ref<Category[]>([])

const statusOptions: { value: EquipmentStatus; label: string }[] = [
  { value: 'available', label: '可借用' },
  { value: 'busy', label: '已借出' },
  { value: 'maintenance', label: '维护中' }
]

const form = reactive({
  name: '',
  model: '',
  categoryIndex: 0,
  statusIndex: 0,
  location: '',
  department: '',
  stock: '1',
  available: '1',
  rating: '5',
  description: '',
  specs: [] as EquipmentSpec[],
  tagsText: ''
})

const categoryNames = computed(() => categories.value.map((item) => item.name))
const statusNames = computed(() => statusOptions.map((item) => item.label))
const currentCategory = computed(() => categoryNames.value[form.categoryIndex] || '请选择分类')
const currentStatus = computed(() => statusNames.value[form.statusIndex] || '请选择状态')

function onPickerChange(e: unknown, key: 'categoryIndex' | 'statusIndex') {
  const value = (e as { detail?: { value?: number | string } }).detail?.value
  form[key] = Number(value ?? 0)
}

function addSpec() {
  form.specs.push({ label: '', value: '' })
}

function removeSpec(index: number) {
  form.specs.splice(index, 1)
}

function validateForm(): string {
  if (!form.name.trim()) return '请填写设备名称'
  if (!form.model.trim()) return '请填写设备型号'
  if (!categoryNames.value.length) return '设备分类未加载，请稍后重试'
  if (!form.location.trim()) return '请填写存放位置'
  if (!form.department.trim()) return '请填写所属实验室'

  const stock = Number(form.stock)
  const available = Number(form.available)
  const rating = Number(form.rating)
  if (!Number.isInteger(stock) || stock <= 0) return '设备总数需为大于 0 的整数'
  if (!Number.isInteger(available) || available < 0) return '可借数量需为不小于 0 的整数'
  if (available > stock) return '可借数量不能超过设备总数'
  if (!Number.isFinite(rating) || rating < 0 || rating > 5) return '设备评分需在 0 - 5 之间'
  if (statusOptions[form.statusIndex].value === 'available' && available === 0) {
    return '「可借用」状态下可借数量需大于 0'
  }
  if (statusOptions[form.statusIndex].value !== 'available' && available > 0) {
    return '「已借出」或「维护中」状态下可借数量应为 0'
  }
  if (!form.description.trim()) return '请填写设备说明'
  return ''
}

function buildPayload(): EquipmentSavePayload {
  return {
    name: form.name.trim(),
    model: form.model.trim(),
    categoryId: categories.value[form.categoryIndex]?.id || '',
    status: statusOptions[form.statusIndex].value,
    location: form.location.trim(),
    department: form.department.trim(),
    stock: Number(form.stock),
    available: Number(form.available),
    rating: Number(form.rating),
    description: form.description.trim(),
    specs: form.specs
      .filter((spec) => spec.label.trim() && spec.value.trim())
      .map((spec) => ({ label: spec.label.trim(), value: spec.value.trim() })),
    tags: form.tagsText
      .split(/[,，、]/)
      .map((tag) => tag.trim())
      .filter(Boolean)
  }
}

function fillForm(item: Equipment) {
  form.name = item.name
  form.model = item.model
  form.location = item.location
  form.department = item.department
  form.stock = String(item.stock)
  form.available = String(item.available)
  form.rating = String(item.rating)
  form.description = item.description
  form.specs = item.specs.map((spec) => ({ ...spec }))
  form.tagsText = item.tags.join('、')

  const categoryIndex = categories.value.findIndex((cat) => cat.id === item.categoryId)
  const statusIndex = statusOptions.findIndex((opt) => opt.value === item.status)
  form.categoryIndex = categoryIndex >= 0 ? categoryIndex : 0
  form.statusIndex = statusIndex >= 0 ? statusIndex : 0
}

async function submit() {
  const message = validateForm()
  if (message) {
    uni.showToast({ title: message, icon: 'none' })
    return
  }
  submitting.value = true
  try {
    const payload = buildPayload()
    if (isEdit.value) {
      await api.adminUpdateEquipment(editId.value, payload)
      uni.showToast({ title: '设备信息已更新', icon: 'success' })
    } else {
      await api.adminCreateEquipment(payload)
      uni.showToast({ title: '设备添加成功', icon: 'success' })
    }
    setTimeout(() => uni.navigateBack(), 700)
  } catch (err) {
    showError(err)
  } finally {
    submitting.value = false
  }
}

async function init(id: string) {
  try {
    categories.value = await api.getCategories()
  } catch (err) {
    showError(err)
    return
  }
  if (!id) return
  isEdit.value = true
  editId.value = id
  try {
    fillForm(await api.adminEquipmentDetail(id))
  } catch (err) {
    showError(err)
  }
}

onLoad((options) => {
  void init(String(options?.id || ''))
})
</script>

<template>
  <view class="page" :class="themeClass">
    <NavBar :title="isEdit ? '编辑设备' : '添加设备'" />

    <view class="content page-pad">
      <view class="tip glass-card">
        <text class="tip-mark">i</text>
        <text class="text-xs t-secondary">
          {{ isEdit ? '修改信息后点击底部按钮保存' : '填写设备信息后即可加入设备清单' }}，带 *
          为必填项
        </text>
      </view>

      <!-- 基本信息 -->
      <view class="section">
        <SectionHeader title="基本信息" subtitle="名称、型号、分类与状态" />
        <view class="form-card glass-card">
          <view class="field">
            <text class="field-label text-xs t-muted"
              >设备名称 <text class="required">*</text></text
            >
            <input
              v-model="form.name"
              class="field-input"
              placeholder="如：数字示波器"
              placeholder-class="input-placeholder"
              :maxlength="30"
            />
          </view>
          <view class="hairline" />
          <view class="field">
            <text class="field-label text-xs t-muted"
              >设备型号 <text class="required">*</text></text
            >
            <input
              v-model="form.model"
              class="field-input"
              placeholder="如：DSO-2104"
              placeholder-class="input-placeholder"
              :maxlength="40"
            />
          </view>
          <view class="hairline" />
          <picker
            mode="selector"
            :range="categoryNames"
            :value="form.categoryIndex"
            @change="onPickerChange($event, 'categoryIndex')"
          >
            <view class="field">
              <text class="field-label text-xs t-muted"
                >设备分类 <text class="required">*</text></text
              >
              <view class="picker-value row between">
                <text class="text-sm">{{ currentCategory }}</text>
                <text class="arrow">›</text>
              </view>
            </view>
          </picker>
          <view class="hairline" />
          <picker
            mode="selector"
            :range="statusNames"
            :value="form.statusIndex"
            @change="onPickerChange($event, 'statusIndex')"
          >
            <view class="field">
              <text class="field-label text-xs t-muted">当前状态</text>
              <view class="picker-value row between">
                <text class="text-sm">{{ currentStatus }}</text>
                <text class="arrow">›</text>
              </view>
            </view>
          </picker>
        </view>
      </view>

      <!-- 存放与归属 -->
      <view class="section">
        <SectionHeader title="存放与归属" subtitle="便于学生查找与领取" />
        <view class="form-card glass-card">
          <view class="field">
            <text class="field-label text-xs t-muted"
              >存放位置 <text class="required">*</text></text
            >
            <input
              v-model="form.location"
              class="field-input"
              placeholder="如：实验楼 A301"
              placeholder-class="input-placeholder"
              :maxlength="40"
            />
          </view>
          <view class="hairline" />
          <view class="field">
            <text class="field-label text-xs t-muted"
              >所属实验室 <text class="required">*</text></text
            >
            <input
              v-model="form.department"
              class="field-input"
              placeholder="如：电子工程实验室"
              placeholder-class="input-placeholder"
              :maxlength="40"
            />
          </view>
        </view>
      </view>

      <!-- 库存与评分 -->
      <view class="section">
        <SectionHeader title="库存与评分" subtitle="可借数量需与当前状态保持一致" />
        <view class="form-card glass-card">
          <view class="field">
            <text class="field-label text-xs t-muted"
              >设备总数 <text class="required">*</text></text
            >
            <input
              v-model="form.stock"
              class="field-input"
              type="number"
              placeholder="请输入设备总数"
              placeholder-class="input-placeholder"
            />
          </view>
          <view class="hairline" />
          <view class="field">
            <text class="field-label text-xs t-muted"
              >当前可借 <text class="required">*</text></text
            >
            <input
              v-model="form.available"
              class="field-input"
              type="number"
              placeholder="请输入可借数量"
              placeholder-class="input-placeholder"
            />
          </view>
          <view class="hairline" />
          <view class="field">
            <text class="field-label text-xs t-muted">设备评分（0 - 5）</text>
            <input
              v-model="form.rating"
              class="field-input"
              type="digit"
              placeholder="如：4.8"
              placeholder-class="input-placeholder"
            />
          </view>
        </view>
        <view class="notice">
          <text class="text-xs t-secondary"
            >「可借用」状态需可借数量大于 0；「已借出」或「维护中」状态可借数量应为 0。</text
          >
        </view>
      </view>

      <!-- 设备说明 -->
      <view class="section">
        <SectionHeader title="设备说明" subtitle="用途、特性与使用提示" />
        <view class="form-card glass-card">
          <view class="field">
            <text class="field-label text-xs t-muted">描述 <text class="required">*</text></text>
            <textarea
              v-model="form.description"
              class="field-textarea"
              placeholder="简要描述设备用途与主要特性"
              placeholder-class="input-placeholder"
              :maxlength="300"
            />
          </view>
        </view>
      </view>

      <!-- 规格参数 -->
      <view class="section">
        <SectionHeader title="规格参数" subtitle="选填，可添加多条参数" />
        <view class="form-card glass-card">
          <view v-if="form.specs.length" class="spec-list">
            <view v-for="(spec, index) in form.specs" :key="index" class="spec-row row gap-12">
              <input
                v-model="spec.label"
                class="spec-input label"
                placeholder="参数名"
                placeholder-class="input-placeholder"
              />
              <input
                v-model="spec.value"
                class="spec-input"
                placeholder="参数值"
                placeholder-class="input-placeholder"
              />
              <text class="spec-remove" @tap="removeSpec(index)">×</text>
            </view>
          </view>
          <view class="add-spec" @tap="addSpec">+ 添加规格</view>
        </view>
      </view>

      <!-- 设备标签 -->
      <view class="section">
        <SectionHeader title="设备标签" subtitle="多个标签使用逗号分隔" />
        <view class="form-card glass-card">
          <view class="field">
            <text class="field-label text-xs t-muted">标签</text>
            <input
              v-model="form.tagsText"
              class="field-input"
              placeholder="如：高精度, 波形存储, 自动测量"
              placeholder-class="input-placeholder"
              :maxlength="100"
            />
          </view>
        </view>
      </view>
    </view>

    <!-- 底部提交栏 -->
    <view class="action-bar" :class="themeClass">
      <view class="action-inner">
        <view class="btn-primary submit" :class="{ disabled: submitting }" @tap="submit">
          {{ submitting ? '保存中...' : isEdit ? '保存修改' : '确认添加' }}
        </view>
      </view>
      <view :style="{ height: 'env(safe-area-inset-bottom)' }" />
    </view>
  </view>
</template>

<style lang="scss" scoped>
.content {
  padding-top: 20rpx;
  padding-bottom: 220rpx;
}
.tip {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 16rpx;
  padding: 20rpx 24rpx;
  border-radius: 22rpx;
}
.tip-mark {
  width: 32rpx;
  height: 32rpx;
  flex-shrink: 0;
  border-radius: 50%;
  border: 1rpx solid var(--primary);
  color: var(--primary);
  font-size: 20rpx;
  font-style: italic;
  display: flex;
  align-items: center;
  justify-content: center;
}
.section {
  margin-top: 40rpx;
}
.form-card {
  padding: 8rpx 28rpx;
}
.field {
  padding: 20rpx 0;
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}
.field-label {
  letter-spacing: 1rpx;
}
.required {
  color: var(--danger);
}
.field-input {
  width: 100%;
  height: 56rpx;
  font-size: 28rpx;
  color: var(--text);
  background: transparent;
  border: none;
  outline: none;
}
.input-placeholder {
  color: var(--text-3);
}
.picker-value {
  height: 56rpx;
}
.arrow {
  font-size: 36rpx;
  color: var(--text-3);
  line-height: 1;
}
.field-textarea {
  width: 100%;
  height: 160rpx;
  font-size: 27rpx;
  line-height: 1.6;
  color: var(--text);
  background: transparent;
  border: none;
  outline: none;
}
.notice {
  margin-top: 16rpx;
  padding: 20rpx 24rpx;
  border-radius: 20rpx;
  background: var(--primary-soft);
  border: 1rpx solid var(--border);
  line-height: 1.6;
}
.spec-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  padding: 20rpx 0 4rpx;
}
.spec-row {
  align-items: center;
}
.spec-input {
  flex: 1;
  min-width: 0;
  height: 68rpx;
  padding: 0 18rpx;
  font-size: 25rpx;
  color: var(--text);
  background: var(--surface);
  border: 1rpx solid var(--border);
  border-radius: 16rpx;
}
.spec-input.label {
  flex: 0.75;
}
.spec-remove {
  width: 56rpx;
  text-align: center;
  font-size: 36rpx;
  color: var(--danger);
}
.add-spec {
  padding: 24rpx 0;
  text-align: center;
  font-size: 25rpx;
  color: var(--primary);
  &:active {
    opacity: 0.7;
  }
}
.action-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  background: var(--nav-bg);
  border-top: 1rpx solid var(--border);
  backdrop-filter: blur(30rpx);
  z-index: 800;
}
.action-inner {
  padding: 20rpx 36rpx;
}
.submit.disabled {
  opacity: 0.7;
}
</style>
