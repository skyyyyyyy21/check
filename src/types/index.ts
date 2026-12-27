// 文件说明：业务类型定义：前后端共用数据契约
export type EquipmentStatus = 'available' | 'busy' | 'maintenance'
export type ReservationStatus = 'pending' | 'approved' | 'rejected' | 'returned' | 'cancelled'

export interface Category {
  id: string
  name: string
  glyph: string
  accent: string
}

export interface EquipmentSpec {
  label: string
  value: string
}

export interface Equipment {
  id: string
  name: string
  model: string
  categoryId: string
  categoryName: string
  glyph: string
  accent: string
  status: EquipmentStatus
  location: string
  department: string
  stock: number
  available: number
  rating: number
  description: string
  specs: EquipmentSpec[]
  tags: string[]
}

/** 新增 / 编辑设备表单载荷：编号、分类文案与视觉标记由后端补全 */
export interface EquipmentSavePayload {
  name: string
  model: string
  categoryId: string
  status: EquipmentStatus
  location: string
  department: string
  stock: number
  available: number
  rating: number
  description: string
  specs: EquipmentSpec[]
  tags: string[]
}

export interface Reservation {
  id: string
  studentId: string
  equipmentId: string
  equipmentName: string
  equipmentGlyph: string
  equipmentAccent: string
  date: string
  startTime: string
  endTime: string
  purpose: string
  contactPhone: string
  status: ReservationStatus
  createdAt: string
  remark?: string
  reviewRemark?: string
}

export interface UserProfile {
  id: string
  name: string
  studentId: string
  college: string
  avatarText: string
  borrowCount: number
  creditScore: number
  phone: string
}

export interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

export interface EquipmentQuery {
  keyword?: string
  categoryId?: string
  status?: EquipmentStatus | 'all'
}

export interface ReservationCreatePayload {
  equipmentId: string
  date: string
  startTime: string
  endTime: string
  purpose: string
  contactPhone: string
  remark?: string
}

export interface Account {
  studentId: string
  password: string
  phone: string
  createdAt: string
}

export interface RegisterPayload {
  studentId: string
  password: string
  phone: string
}

export interface LoginPayload {
  studentId: string
  password: string
}

export interface LoginResult {
  studentId: string
  phone: string
  profile: UserProfile
}

export interface SendCodeResult {
  /** 仅 Mock 模式返回，用于演示验证码；真实后端通过短信下发 */
  demoCode?: string
  expiresIn: number
}

export interface ResetPasswordPayload {
  phone: string
  code: string
  password: string
}

export interface ReviewPayload {
  id: string
  status: Extract<ReservationStatus, 'approved' | 'rejected'>
  remark?: string
}

export interface AdminProfile {
  username: string
  name: string
  role: 'admin'
}

export interface AdminLoginPayload {
  username: string
  password: string
}
