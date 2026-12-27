// 文件说明：业务 API 层：页面只调用此处的接口方法
import type {
  AdminLoginPayload,
  AdminProfile,
  Category,
  Equipment,
  EquipmentQuery,
  EquipmentSavePayload,
  LoginPayload,
  LoginResult,
  RegisterPayload,
  Reservation,
  ReservationCreatePayload,
  ResetPasswordPayload,
  ReviewPayload,
  SendCodeResult,
  UserProfile
} from '@/types'
import { request } from '@/utils/request'

export const api = {
  getCategories: () => request<Category[]>({ action: 'equipment/categories' }),

  getEquipmentList: (params: EquipmentQuery = {}) =>
    request<Equipment[]>({ action: 'equipment/list', data: params as Record<string, unknown> }),

  getEquipmentDetail: (id: string) =>
    request<Equipment>({ action: 'equipment/detail', data: { id } }),

  getReservationList: (status = 'all', studentId?: string) =>
    request<Reservation[]>({ action: 'reservation/list', data: { status, studentId } }),

  createReservation: (payload: ReservationCreatePayload, studentId?: string) =>
    request<Reservation>({
      action: 'reservation/create',
      data: { ...payload, studentId } as unknown as Record<string, unknown>
    }),

  cancelReservation: (id: string) =>
    request<boolean>({ action: 'reservation/cancel', data: { id } }),

  checkStudent: (studentId: string) =>
    request<{ valid: boolean }>({ action: 'auth/check-student', data: { studentId } }),

  register: (payload: RegisterPayload) =>
    request<{ studentId: string }>({
      action: 'auth/register',
      data: payload as unknown as Record<string, unknown>
    }),

  login: (payload: LoginPayload) =>
    request<LoginResult>({
      action: 'auth/login',
      data: payload as unknown as Record<string, unknown>
    }),

  sendCode: (phone: string) =>
    request<SendCodeResult>({ action: 'auth/send-code', data: { phone } }),

  resetPassword: (payload: ResetPasswordPayload) =>
    request<boolean>({
      action: 'auth/reset-password',
      data: payload as unknown as Record<string, unknown>
    }),

  adminLogin: (payload: AdminLoginPayload) =>
    request<AdminProfile>({
      action: 'admin/login',
      data: payload as unknown as Record<string, unknown>
    }),

  adminReservations: (status = 'all') =>
    request<Reservation[]>({ action: 'admin/reservations', data: { status } }),

  reviewReservation: (payload: ReviewPayload) =>
    request<boolean>({
      action: 'admin/review',
      data: payload as unknown as Record<string, unknown>
    }),

  adminEquipmentList: () => request<Equipment[]>({ action: 'admin/equipment/list' }),

  adminEquipmentDetail: (id: string) =>
    request<Equipment>({ action: 'admin/equipment/detail', data: { id } }),

  adminCreateEquipment: (payload: EquipmentSavePayload) =>
    request<Equipment>({
      action: 'admin/equipment/create',
      data: payload as unknown as Record<string, unknown>
    }),

  adminUpdateEquipment: (id: string, payload: EquipmentSavePayload) =>
    request<Equipment>({
      action: 'admin/equipment/update',
      data: { id, ...payload } as unknown as Record<string, unknown>
    }),

  adminDeleteEquipment: (id: string) =>
    request<boolean>({ action: 'admin/equipment/delete', data: { id } }),

  getProfile: (studentId?: string) =>
    request<UserProfile>({ action: 'user/profile', data: studentId ? { studentId } : {} }),

  updateProfile: (payload: Partial<UserProfile>) =>
    request<UserProfile>({ action: 'user/update', data: payload as Record<string, unknown> })
}
