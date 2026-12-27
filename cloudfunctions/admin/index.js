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
  }
}

exports.main = async (event) => handle(handlers, event)
