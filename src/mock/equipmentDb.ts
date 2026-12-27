// 文件说明：Mock 设备库：基于内存数组的增删改查与本地持久化
import type { Equipment, EquipmentSavePayload } from '@/types'
import { categories, equipmentList } from './data'

const STORAGE_KEY = 'lab-mock-equipment'

/** 恢复本地缓存；原地替换内容，保证其他模块持有的仍是同一份数组引用 */
function restore() {
  try {
    const saved = uni.getStorageSync<Equipment[]>(STORAGE_KEY)
    if (Array.isArray(saved)) equipmentList.splice(0, equipmentList.length, ...saved)
  } catch {
    // 读取失败时沿用内置种子数据
  }
}
restore()

function persist() {
  try {
    uni.setStorageSync(STORAGE_KEY, equipmentList)
  } catch {
    // H5 隐私模式下可能写入失败，内存仍可运行
  }
}

/** 按现有编号最大值递增生成 EQ-xxxx */
function nextId(): string {
  const max = equipmentList.reduce((acc, item) => {
    const num = Number(item.id.replace(/^EQ-/, ''))
    return Number.isFinite(num) ? Math.max(acc, num) : acc
  }, 1000)
  return `EQ-${max + 1}`
}

function categoryOf(id: string) {
  return categories.find((item) => item.id === id) || categories[0]
}

function buildEquipment(id: string, payload: EquipmentSavePayload): Equipment {
  const category = categoryOf(payload.categoryId)
  return {
    id,
    name: payload.name.trim(),
    model: payload.model.trim(),
    categoryId: category.id,
    categoryName: category.name,
    glyph: category.glyph,
    accent: category.accent,
    status: payload.status,
    location: payload.location.trim(),
    department: payload.department.trim(),
    stock: payload.stock,
    available: payload.available,
    rating: payload.rating,
    description: payload.description.trim(),
    specs: payload.specs.map((spec) => ({ label: spec.label.trim(), value: spec.value.trim() })),
    tags: payload.tags.map((tag) => tag.trim()).filter(Boolean)
  }
}

export const equipmentDb = {
  all(): Equipment[] {
    return [...equipmentList]
  },

  find(id: string) {
    return equipmentList.find((item) => item.id === id)
  },

  create(payload: EquipmentSavePayload): Equipment {
    const item = buildEquipment(nextId(), payload)
    equipmentList.unshift(item)
    persist()
    return item
  },

  update(id: string, payload: EquipmentSavePayload): Equipment | undefined {
    const index = equipmentList.findIndex((item) => item.id === id)
    if (index < 0) return undefined
    const item = buildEquipment(id, payload)
    equipmentList.splice(index, 1, item)
    persist()
    return item
  },

  remove(id: string): boolean {
    const index = equipmentList.findIndex((item) => item.id === id)
    if (index < 0) return false
    equipmentList.splice(index, 1)
    persist()
    return true
  }
}
