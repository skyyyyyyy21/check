// 文件说明：Mock 接口注册：模拟后端全部 action
import type {
  AdminLoginPayload,
  AdminProfile,
  ApiResponse,
  Equipment,
  EquipmentSavePayload,
  EquipmentSpec,
  EquipmentStatus,
  LoginPayload,
  LoginResult,
  RegisterPayload,
  Reservation,
  ReservationCreatePayload,
  ReservationStatus,
  ResetPasswordPayload,
  ReviewPayload,
  SendCodeResult
} from '@/types'
import { authConfig, isSchoolStudentId, isValidPhone } from '@/config/auth'
import { registerMockHandlers } from '@/utils/request'
import { accountDb } from './accounts'
import { categories, currentUser, equipmentList, reservationList } from './data'
import { equipmentDb } from './equipmentDb'

const ok = <T>(data: T): ApiResponse<T> => ({ code: 0, message: 'ok', data })
const fail = <T>(message: string): ApiResponse<T> => ({ code: 1, message, data: null as T })

/** 将请求参数归一化为设备保存载荷，避免非法值进入 Mock 数据 */
function parseEquipmentPayload(params: Record<string, unknown>): EquipmentSavePayload {
  const rawSpecs = Array.isArray(params.specs) ? (params.specs as EquipmentSpec[]) : []
  const rawTags = Array.isArray(params.tags) ? (params.tags as string[]) : []
  const rawStatus = String(params.status || '')
  const status: EquipmentStatus = ['available', 'busy', 'maintenance'].includes(rawStatus)
    ? (rawStatus as EquipmentStatus)
    : 'available'

  return {
    name: String(params.name || '').trim(),
    model: String(params.model || '').trim(),
    categoryId: String(params.categoryId || '').trim(),
    status,
    location: String(params.location || '').trim(),
    department: String(params.department || '').trim(),
    stock: Math.max(0, Number(params.stock) || 0),
    available: Math.max(0, Number(params.available) || 0),
    rating: Math.min(5, Math.max(0, Number(params.rating) || 0)),
    description: String(params.description || '').trim(),
    specs: rawSpecs
      .filter((spec) => spec && String(spec.label || '').trim() && String(spec.value || '').trim())
      .map((spec) => ({ label: String(spec.label).trim(), value: String(spec.value).trim() })),
    tags: rawTags.map((tag) => String(tag).trim()).filter(Boolean)
  }
}

/** 设备保存前校验，返回空串表示通过 */
function validateEquipment(payload: EquipmentSavePayload): string {
  if (!payload.name) return '请填写设备名称'
  if (!payload.model) return '请填写设备型号'
  if (!categories.some((item) => item.id === payload.categoryId)) return '请选择有效的设备分类'
  if (!payload.location) return '请填写存放位置'
  if (!payload.department) return '请填写所属实验室'
  if (payload.stock <= 0) return '设备总数需大于 0'
  if (payload.available > payload.stock) return '可借数量不能超过设备总数'
  if (payload.available === 0 && payload.status === 'available') {
    return '「可借用」状态下可借数量需大于 0'
  }
  if (payload.available > 0 && payload.status !== 'available') {
    return '「已借出」或「维护中」状态下可借数量应为 0'
  }
  if (!payload.description) return '请填写设备说明'
  return ''
}

registerMockHandlers({
  'equipment/categories': () => ok(categories),

  'equipment/list': (params) => {
    const keyword = String(params.keyword || '')
      .trim()
      .toLowerCase()
    const categoryId = String(params.categoryId || 'all')
    const status = String(params.status || 'all')

    const result = equipmentList.filter((item) => {
      const matchKeyword =
        !keyword ||
        item.name.toLowerCase().includes(keyword) ||
        item.model.toLowerCase().includes(keyword) ||
        item.categoryName.toLowerCase().includes(keyword) ||
        item.tags.some((tag) => tag.toLowerCase().includes(keyword))
      const matchCategory = categoryId === 'all' || item.categoryId === categoryId
      const matchStatus = status === 'all' || item.status === status
      return matchKeyword && matchCategory && matchStatus
    })
    return ok(result)
  },

  'equipment/detail': (params) => {
    const item = equipmentList.find((item) => item.id === params.id)
    return item ? ok(item) : fail<Equipment>('设备不存在')
  },

  'reservation/list': (params) => {
    const status = String(params.status || 'all')
    const studentId = String(params.studentId || '')
    const result = reservationList.filter((item) => {
      const matchStudent = !studentId || item.studentId === studentId
      const matchStatus = status === 'all' || item.status === status
      return matchStudent && matchStatus
    })
    return ok(result)
  },

  'reservation/create': (params) => {
    const payload = params as unknown as ReservationCreatePayload
    const equipment = equipmentList.find((item) => item.id === payload.equipmentId)
    if (!equipment) return fail<Reservation>('设备不存在')

    const now = new Date()
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
    const item: Reservation = {
      id: `RS-${stamp}-${String(reservationList.length + 1).padStart(3, '0')}`,
      studentId: String(params.studentId || ''),
      equipmentId: equipment.id,
      equipmentName: equipment.name,
      equipmentGlyph: equipment.glyph,
      equipmentAccent: equipment.accent,
      date: payload.date,
      startTime: payload.startTime,
      endTime: payload.endTime,
      purpose: payload.purpose,
      contactPhone: payload.contactPhone,
      status: 'pending',
      createdAt: `${stamp} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
      remark: payload.remark
    }
    reservationList.unshift(item)
    return ok(item)
  },

  'reservation/cancel': (params) => {
    const item = reservationList.find((r) => r.id === params.id)
    if (!item) return fail<boolean>('预约记录不存在')
    item.status = 'cancelled' as ReservationStatus
    return ok(true)
  },

  'auth/check-student': (params) => {
    const studentId = String(params.studentId || '').trim()
    return ok({ valid: isSchoolStudentId(studentId) })
  },

  'auth/register': (params) => {
    const payload = params as unknown as RegisterPayload
    const studentId = payload.studentId.trim()
    const phone = payload.phone.trim()
    const password = String(payload.password)

    if (!isSchoolStudentId(studentId)) return fail('学号不符合本校学生规则')
    if (!isValidPhone(phone)) return fail('手机号格式不正确')
    if (password.length < authConfig.minPasswordLength)
      return fail(`密码至少 ${authConfig.minPasswordLength} 位`)
    if (accountDb.findById(studentId)) return fail('该学号已注册')
    if (accountDb.findByPhone(phone)) return fail('该手机号已被注册')

    const account = accountDb.create(studentId, password, phone)
    return ok({ studentId: account.studentId })
  },

  'auth/login': (params) => {
    const payload = params as unknown as LoginPayload
    const studentId = payload.studentId.trim()
    if (!isSchoolStudentId(studentId)) return fail('仅限本校学生登录')

    const account = accountDb.findById(studentId)
    if (!account) return fail('学号未注册，请先注册')
    if (account.password !== String(payload.password)) return fail('密码错误')

    return ok<LoginResult>({
      studentId: account.studentId,
      phone: account.phone,
      profile: accountDb.toProfile(account)
    })
  },

  'auth/send-code': (params) => {
    const phone = String(params.phone || '').trim()
    if (!isValidPhone(phone)) return fail('手机号格式不正确')
    if (!accountDb.findByPhone(phone)) return fail('该手机号未注册')

    const demoCode = accountDb.sendCode(phone)
    return ok<SendCodeResult>({ demoCode, expiresIn: authConfig.codeExpireSeconds })
  },

  'auth/reset-password': (params) => {
    const payload = params as unknown as ResetPasswordPayload
    const phone = payload.phone.trim()
    if (!accountDb.findByPhone(phone)) return fail('该手机号未注册')
    if (!accountDb.verifyCode(phone, payload.code)) return fail('验证码错误或已过期')
    if (String(payload.password).length < authConfig.minPasswordLength)
      return fail(`密码至少 ${authConfig.minPasswordLength} 位`)

    accountDb.updatePassword(phone, String(payload.password))
    return ok(true)
  },

  'admin/login': (params) => {
    const payload = params as unknown as AdminLoginPayload
    if (!accountDb.verifyAdmin(payload.username, payload.password)) {
      return fail<AdminProfile>('管理员账号或密码错误')
    }
    return ok<AdminProfile>(accountDb.adminProfile())
  },

  'admin/reservations': (params) => {
    const status = String(params.status || 'all')
    const result = reservationList.filter((item) => status === 'all' || item.status === status)
    return ok(result)
  },

  'admin/review': (params) => {
    const payload = params as unknown as ReviewPayload
    const item = reservationList.find((item) => item.id === payload.id)
    if (!item) return fail<boolean>('预约记录不存在')
    if (item.status !== 'pending') return fail<boolean>('该预约已审核')
    if (payload.status === 'rejected' && !payload.remark?.trim()) {
      return fail<boolean>('驳回必须填写审核意见')
    }
    item.status = payload.status
    item.reviewRemark = payload.remark?.trim()
    return ok(true)
  },

  'admin/equipment/list': () => ok(equipmentDb.all()),

  'admin/equipment/detail': (params) => {
    const item = equipmentDb.find(String(params.id || ''))
    return item ? ok(item) : fail<Equipment>('设备不存在')
  },

  'admin/equipment/create': (params) => {
    const payload = parseEquipmentPayload(params)
    const message = validateEquipment(payload)
    if (message) return fail<Equipment>(message)
    return ok(equipmentDb.create(payload))
  },

  'admin/equipment/update': (params) => {
    const id = String(params.id || '')
    const payload = parseEquipmentPayload(params)
    const message = validateEquipment(payload)
    if (message) return fail<Equipment>(message)
    const item = equipmentDb.update(id, payload)
    return item ? ok(item) : fail<Equipment>('设备不存在')
  },

  'admin/equipment/delete': (params) => {
    const id = String(params.id || '')
    const inUse = reservationList.some(
      (item) => item.equipmentId === id && ['pending', 'approved'].includes(item.status)
    )
    if (inUse) return fail<boolean>('该设备存在进行中的预约，暂不可删除')
    return equipmentDb.remove(id) ? ok(true) : fail<boolean>('设备不存在')
  },

  'user/profile': (params) => {
    const studentId = String(params.studentId || '').trim()
    const account = studentId ? accountDb.findById(studentId) : undefined
    return ok(account ? accountDb.toProfile(account) : currentUser)
  },

  'user/update': (params) => {
    Object.assign(currentUser, params)
    return ok(currentUser)
  }
})
