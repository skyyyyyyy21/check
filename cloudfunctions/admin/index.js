/**
 * 云函数：admin
 * 负责管理员登录、预约列表查询与审核
 * 入参：event.action 为 'login' | 'reservations' | 'review'
 *
 * 依赖集合：admins、reservations
 * 规则：仅 pending 状态可审核；驳回必须填写 remark
 * 安全：管理端接口应校验管理员身份（见 README 第 7.4 节）
 */
const crypto = require('crypto')
const { cloud, ok, fail, handle, getDb, stripId, nowText } = require('./_shared')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const SCRYPT_KEYLEN = 32

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(String(password), salt, SCRYPT_KEYLEN).toString('hex')
  return `${salt}:${hash}`
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false
  const [salt, hash] = stored.split(':')
  const calc = crypto.scryptSync(String(password), salt, SCRYPT_KEYLEN).toString('hex')
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(calc, 'hex'))
}

/** 演示管理员：可在 admins 集合中创建 username=admin 的记录 */
async function verifyAdmin(username, password) {
  const uname = String(username || '').trim()
  if (!uname) return null

  const { data } = await getDb().collection('admins').where({ username: uname }).limit(1).get()
  if (!data.length) return null

  const admin = data[0]
  const stored = admin.passwordHash || ''
  const valid = stored.includes(':')
    ? verifyPassword(password, stored)
    : String(admin.password) === String(password) // 兼容明文初始记录
  if (!valid) return null

  return {
    username: admin.username,
    name: admin.name || '实验室管理员',
    role: 'admin'
  }
}

const handlers = {
  login: async (event) => {
    const profile = await verifyAdmin(event.username, event.password)
    if (!profile) return fail('管理员账号或密码错误')
    return ok(profile)
  },

  reservations: async (event) => {
    const status = String(event.status || 'all')

    const where = {}
    if (status !== 'all') where.status = status

    const { data } = await getDb()
      .collection('reservations')
      .where(where)
      .orderBy('createdAt', 'desc')
      .limit(100)
      .get()

    return ok(data.map(stripId))
  },

  review: async (event) => {
    const id = String(event.id || '').trim()
    const status = String(event.status || '')
    const remark = event.remark ? String(event.remark).trim() : ''

    if (!id) return fail('预约 ID 不能为空')
    if (status !== 'approved' && status !== 'rejected') {
      return fail('审核状态只能是 approved 或 rejected')
    }
    if (status === 'rejected' && !remark) return fail('驳回必须填写审核意见')

    const { data } = await getDb().collection('reservations').where({ id }).limit(1).get()
    if (!data.length) return fail('预约记录不存在')

    const item = data[0]
    if (item.status !== 'pending') return fail('该预约已审核')

    await getDb()
      .collection('reservations')
      .doc(item._id)
      .update({
        data: {
          status,
          reviewRemark: remark,
          reviewedAt: nowText(),
          reviewedBy: String(event.adminUsername || 'admin')
        }
      })

    return ok(true)
  },

  /* ------------------------------ 设备管理 ------------------------------ */

  'equipment/list': async () => {
    const { data } = await getDb().collection('equipment').limit(100).get()
    return ok(data.map(stripId))
  },

  'equipment/detail': async (event) => {
    const id = String(event.id || '').trim()
    if (!id) return fail('设备 ID 不能为空')

    const { data } = await getDb().collection('equipment').where({ id }).limit(1).get()
    if (!data.length) return fail('设备不存在')
    return ok(stripId(data[0]))
  },

  'equipment/create': async (event) => {
    const payload = parseEquipmentPayload(event)
    const message = validateEquipment(payload)
    if (message) return fail(message)

    const { data: categories } = await getDb().collection('categories').limit(100).get()
    const category = categories.find((c) => String(c.id || c._id) === payload.categoryId)

    const item = {
      ...buildEquipmentPayload(payload, category),
      id: await nextEquipmentId(),
      categoryName: category ? category.name : '',
      glyph: category ? category.glyph || '' : '',
      accent: category ? category.accent || '' : ''
    }

    await getDb().collection('equipment').add({ data: item })
    return ok(item)
  },

  'equipment/update': async (event) => {
    const id = String(event.id || '').trim()
    if (!id) return fail('设备 ID 不能为空')

    const payload = parseEquipmentPayload(event)
    const message = validateEquipment(payload)
    if (message) return fail(message)

    const { data } = await getDb().collection('equipment').where({ id }).limit(1).get()
    if (!data.length) return fail('设备不存在')

    const { data: categories } = await getDb().collection('categories').limit(100).get()
    const category = categories.find((c) => String(c.id || c._id) === payload.categoryId)

    const updated = {
      ...buildEquipmentPayload(payload, category),
      categoryName: category ? category.name : '',
      glyph: category ? category.glyph || '' : '',
      accent: category ? category.accent || '' : ''
    }

    await getDb()
      .collection('equipment')
      .doc(data[0]._id)
      .update({ data: updated })
    return ok({ ...updated, id })
  },

  'equipment/delete': async (event) => {
    const id = String(event.id || '').trim()
    if (!id) return fail('设备 ID 不能为空')

    const { data } = await getDb().collection('equipment').where({ id }).limit(1).get()
    if (!data.length) return fail('设备不存在')

    // 存在进行中预约的设备不允许删除
    const { data: reservations } = await getDb()
      .collection('reservations')
      .where({ equipmentId: id })
      .limit(100)
      .get()
    const inUse = reservations.some((item) =>
      ['pending', 'approved'].includes(String(item.status))
    )
    if (inUse) return fail('该设备存在进行中的预约，暂不可删除')

    await getDb().collection('equipment').doc(data[0]._id).remove()
    return ok(true)
  }
}

/* ------------------------------ 设备管理工具 ------------------------------ */

/** 按现有编号最大值递增生成 EQ-xxxx */
async function nextEquipmentId() {
  const { data } = await getDb().collection('equipment').limit(100).get()
  const max = data.reduce((acc, item) => {
    const num = Number(String(item.id || '').replace(/^EQ-/, ''))
    return Number.isFinite(num) ? Math.max(acc, num) : acc
  }, 1000)
  return `EQ-${max + 1}`
}

/** 把入参归一化为可入库字段，非法值给默认值 */
function parseEquipmentPayload(params) {
  const rawSpecs = Array.isArray(params.specs) ? params.specs : []
  const rawTags = Array.isArray(params.tags) ? params.tags : []
  const rawStatus = String(params.status || '')
  const status = ['available', 'busy', 'maintenance'].includes(rawStatus) ? rawStatus : 'available'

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

/** 保存前校验，返回空串表示通过 */
function validateEquipment(payload) {
  if (!payload.name) return '请填写设备名称'
  if (!payload.model) return '请填写设备型号'
  if (!payload.categoryId) return '请选择有效的设备分类'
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

/** 构造入库字段（分类展示字段由调用方补） */
function buildEquipmentPayload(payload) {
  return {
    name: payload.name,
    model: payload.model,
    categoryId: payload.categoryId,
    status: payload.status,
    location: payload.location,
    department: payload.department,
    stock: payload.stock,
    available: payload.available,
    rating: payload.rating,
    description: payload.description,
    specs: payload.specs,
    tags: payload.tags
  }
}

exports.main = async (event) => {
  const rawAction = String((event && event.action) || '').trim()
  let action = rawAction

  // 只去掉最前面的 admin/，保留 equipment/list 这种多级 action
  if (action.startsWith('admin/')) {
    action = action.slice('admin/'.length)
  }

  return handle(handlers, { ...event, action, rawAction })
}