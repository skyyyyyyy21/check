// 文件说明：格式化工具：日期、状态文案与标签色
import type { EquipmentStatus, ReservationStatus } from '@/types'

export const equipmentStatusMap: Record<EquipmentStatus, { label: string; tone: string }> = {
  available: { label: '可借用', tone: 'success' },
  busy: { label: '已借出', tone: 'warning' },
  maintenance: { label: '维护中', tone: 'muted' }
}

export const reservationStatusMap: Record<ReservationStatus, { label: string; tone: string }> = {
  pending: { label: '待审核', tone: 'warning' },
  approved: { label: '已通过', tone: 'success' },
  rejected: { label: '已驳回', tone: 'danger' },
  returned: { label: '已归还', tone: 'muted' },
  cancelled: { label: '已取消', tone: 'muted' }
}

export const reservationTabs = [
  { value: 'all', label: '全部' },
  { value: 'pending', label: '待审核' },
  { value: 'approved', label: '已通过' },
  { value: 'returned', label: '已归还' }
] as const

/** 将 yyyy-mm-dd 转为「12月18日 周四」 */
export function formatDate(value: string): string {
  if (!value) return ''
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return value
  const date = new Date(year, month - 1, day)
  const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][date.getDay()]
  return `${month}月${day}日 ${week}`
}

export function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function addDays(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
