/**
 * 一次性初始化脚本云函数：导入演示数据
 * 用法：在开发者工具里右键本目录「上传并部署」，然后在云函数测试里调用一次
 * 注意：重复调用会按唯一字段去重，不会重复插入
 *
 * 导入集合：categories、equipment、accounts、admins
 * 演示账号密码采用 scrypt 哈希后写入
 */
const crypto = require('crypto')
const cloud = require('wx-server-sdk')
const seed = require('./seed-data.json')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const SCRYPT_KEYLEN = 32

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(String(password), salt, SCRYPT_KEYLEN).toString('hex')
  return `${salt}:${hash}`
}

async function insertIfAbsent(collection, where, data) {
  const db = cloud.database()
  const { data: exists } = await db.collection(collection).where(where).limit(1).get()
  if (exists.length) return false
  await db.collection(collection).add({ data })
  return true
}

exports.main = async () => {
  const db = cloud.database()
  const result = { categories: 0, equipment: 0, accounts: 0, admins: 0 }

  for (const item of seed.categories) {
    if (await insertIfAbsent('categories', { id: item.id }, item)) result.categories++
  }

  for (const item of seed.equipment) {
    if (await insertIfAbsent('equipment', { id: item.id }, item)) result.equipment++
  }

  for (const item of seed.accounts) {
    const data = {
      studentId: item.studentId,
      phone: item.phone,
      passwordHash: hashPassword(item.password),
      profile: item.profile,
      createdAt: new Date().toISOString()
    }
    if (await insertIfAbsent('accounts', { studentId: item.studentId }, data)) result.accounts++
  }

  for (const item of seed.admins) {
    const data = {
      username: item.username,
      passwordHash: hashPassword(item.password),
      name: item.name
    }
    if (await insertIfAbsent('admins', { username: item.username }, data)) result.admins++
  }

  return { code: 0, message: 'ok', data: result }
}
