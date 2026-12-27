/**
 * 云函数：user
 * 负责用户资料查询与更新
 * 入参：event.action 为 'profile' | 'update'
 *
 * 依赖集合：accounts（资料存于 account.profile）
 * 规则：phone 必须脱敏返回；不允许修改 studentId / id / phone
 */
const { cloud, ok, fail, handle, getDb, maskPhone } = require('./_shared')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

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

async function findAccount(studentId) {
  const { data } = await getDb().collection('accounts').where({ studentId }).limit(1).get()
  return data[0] || null
}

const handlers = {
  profile: async (event) => {
    const studentId = String(event.studentId || '').trim()
    if (!studentId) return fail('缺少学号')

    const account = await findAccount(studentId)
    if (!account) return fail('用户不存在')

    return ok(toProfile(account))
  },

  update: async (event) => {
    // 注意：生产环境应从登录态取学号，这里兼容前端传入 studentId
    const studentId = String(event.studentId || '').trim()
    if (!studentId) return fail('缺少学号')

    const account = await findAccount(studentId)
    if (!account) return fail('用户不存在')

    const current = account.profile || {}
    const next = {
      name: current.name || '同学',
      college: current.college || '本校学生',
      avatarText: current.avatarText || account.studentId.slice(-2),
      borrowCount: current.borrowCount || 0,
      creditScore: typeof current.creditScore === 'number' ? current.creditScore : 100
    }

    // 白名单字段：只允许更新展示类资料
    if (event.name !== undefined) next.name = String(event.name).trim()
    if (event.college !== undefined) next.college = String(event.college).trim()
    if (event.avatarText !== undefined) next.avatarText = String(event.avatarText).trim()
    if (event.borrowCount !== undefined) next.borrowCount = Number(event.borrowCount) || 0
    if (event.creditScore !== undefined) next.creditScore = Number(event.creditScore) || 100

    await getDb()
      .collection('accounts')
      .doc(account._id)
      .update({ data: { profile: next } })

    return ok(toProfile({ ...account, profile: next }))
  }
}

exports.main = async (event) => {
  const rawAction = String((event && event.action) || '').trim()
  const action = rawAction.split('/').pop()
  return handle(handlers, { ...event, action, rawAction })
}
