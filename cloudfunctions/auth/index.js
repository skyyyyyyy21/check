/**
 * 云函数：auth
 * 负责学生注册、登录、学号校验、验证码与重置密码
 * 入参：event.action 为
 *   'check-student' | 'register' | 'login' | 'send-code' | 'reset-password'
 *
 * 依赖集合：accounts、verification_codes、users（资料）
 * 注意：密码使用 Node 内置 crypto scrypt 哈希，不落明文
 */
const crypto = require('crypto')
const {
  cloud,
  ok,
  fail,
  handle,
  getDb,
  stripId,
  isSchoolStudentId,
  isValidPhone,
  maskPhone,
  nowText,
  MIN_PASSWORD_LENGTH,
  CODE_EXPIRE_SECONDS
} = require('./_shared')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

/* -------------------------------- 密码哈希 -------------------------------- */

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

/* -------------------------------- 资料组装 -------------------------------- */

/** 把账号记录组装成前端 UserProfile（手机号脱敏） */
function toProfile(account) {
  const profile = account.profile || {}
  return {
    id: account.studentId,
    name: profile.name || '同学',
    studentId: account.studentId,
    college: profile.college || '本校学生',
    avatarText: profile.avatarText || account.studentId.slice(-2),
    borrowCount: profile.borrowCount || 0,
    creditScore: typeof profile.creditScore === 'number' ? profile.creditScore : 100,
    phone: maskPhone(account.phone)
  }
}

async function findAccountByStudentId(studentId) {
  const { data } = await getDb().collection('accounts').where({ studentId }).limit(1).get()
  return data[0] || null
}

async function findAccountByPhone(phone) {
  const { data } = await getDb().collection('accounts').where({ phone }).limit(1).get()
  return data[0] || null
}

/* ---------------------------------- 处理 ---------------------------------- */

const handlers = {
  'check-student': async (event) => {
    const studentId = String(event.studentId || '').trim()
    return ok({ valid: isSchoolStudentId(studentId) })
  },

  register: async (event) => {
    const studentId = String(event.studentId || '').trim()
    const phone = String(event.phone || '').trim()
    const password = String(event.password || '')

    if (!isSchoolStudentId(studentId)) return fail('学号不符合本校学生规则')
    if (!isValidPhone(phone)) return fail('手机号格式不正确')
    if (password.length < MIN_PASSWORD_LENGTH) {
      return fail(`密码至少 ${MIN_PASSWORD_LENGTH} 位`)
    }
    if (await findAccountByStudentId(studentId)) return fail('该学号已注册')
    if (await findAccountByPhone(phone)) return fail('该手机号已被注册')

    await getDb()
      .collection('accounts')
      .add({
        data: {
          studentId,
          phone,
          passwordHash: hashPassword(password),
          createdAt: nowText(),
          profile: {
            name: '同学',
            college: '本校学生',
            avatarText: studentId.slice(-2),
            borrowCount: 0,
            creditScore: 100
          }
        }
      })

    return ok({ studentId })
  },

  login: async (event) => {
    const studentId = String(event.studentId || '').trim()
    const password = String(event.password || '')

    if (!isSchoolStudentId(studentId)) return fail('仅限本校学生登录')

    const account = await findAccountByStudentId(studentId)
    if (!account) return fail('学号未注册，请先注册')
    if (!verifyPassword(password, account.passwordHash)) return fail('密码错误')

    return ok({
      studentId: account.studentId,
      phone: account.phone,
      profile: toProfile(account)
    })
  },

  'send-code': async (event) => {
    const phone = String(event.phone || '').trim()
    if (!isValidPhone(phone)) return fail('手机号格式不正确')

    const account = await findAccountByPhone(phone)
    if (!account) return fail('该手机号未注册')

    const code = String(Math.floor(100000 + Math.random() * 900000))
    await getDb()
      .collection('verification_codes')
      .add({
        data: {
          phone,
          code,
          expiresAt: Date.now() + CODE_EXPIRE_SECONDS * 1000,
          used: false,
          createdAt: Date.now()
        }
      })

    // 真实环境应接入短信服务下发验证码，此处不返回 code
    return ok({ expiresIn: CODE_EXPIRE_SECONDS })
  },

  'reset-password': async (event) => {
    const phone = String(event.phone || '').trim()
    const code = String(event.code || '').trim()
    const password = String(event.password || '')

    const account = await findAccountByPhone(phone)
    if (!account) return fail('该手机号未注册')
    if (password.length < MIN_PASSWORD_LENGTH) {
      return fail(`密码至少 ${MIN_PASSWORD_LENGTH} 位`)
    }

    const { data: codes } = await getDb()
      .collection('verification_codes')
      .where({ phone, code, used: false })
      .orderBy('createdAt', 'desc')
      .limit(5)
      .get()

    const record = codes.find((item) => item.expiresAt > Date.now())
    if (!record) return fail('验证码错误或已过期')

    await getDb()
      .collection('accounts')
      .doc(account._id)
      .update({ data: { passwordHash: hashPassword(password) } })
    await getDb().collection('verification_codes').doc(record._id).update({ data: { used: true } })

    return ok(true)
  }
}

exports.main = async (event) => {
  const rawAction = String((event && event.action) || '').trim()
  const action = rawAction.split('/').pop()
  return handle(handlers, { ...event, action, rawAction })
}
