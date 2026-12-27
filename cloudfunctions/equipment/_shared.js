/**
 * 云函数公共工具：统一响应格式、参数校验、集合引用
 * 所有云函数通过 require('./_shared') 引用本文件
 * 注意：本文件不调用 cloud.init，由各云函数入口自行初始化
 */
const cloud = require('wx-server-sdk')

const STUDENT_ID_PATTERN = /^\d{4}(01|02|03)\d{6}$/
const PHONE_PATTERN = /^1[3-9]\d{9}$/
const MIN_PASSWORD_LENGTH = 6
const CODE_EXPIRE_SECONDS = 300

/** 成功响应 */
function ok(data) {
  return { code: 0, message: 'ok', data }
}

/** 失败响应 */
function fail(message) {
  return { code: 1, message: message || '操作失败', data: null }
}

/** 云函数入口公共包装：捕获异常并统一返回 */
async function handle(handlers, event) {
  const action = String(event.action || '')
  const handler = handlers[action]
  if (!handler) return fail(`未找到接口：${action}`)

  try {
    const result = await handler(event)
    if (result && typeof result.code === 'number') return result
    return ok(result)
  } catch (err) {
    return fail(err && err.message ? err.message : '服务异常，请稍后重试')
  }
}

/* -------------------------------- 校验工具 -------------------------------- */

function isSchoolStudentId(value) {
  return STUDENT_ID_PATTERN.test(String(value || '').trim())
}

function isValidPhone(value) {
  return PHONE_PATTERN.test(String(value || '').trim())
}

function maskPhone(phone) {
  return String(phone || '').replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2')
}

function nowText() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`
}

/* -------------------------------- 数据工具 -------------------------------- */

function getDb() {
  return cloud.database()
}

/** 把 _id 从记录里去掉，保持与前端 DTO 一致 */
function stripId(doc) {
  if (!doc) return doc
  const { _id, ...rest } = doc
  return rest
}

module.exports = {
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
  STUDENT_ID_PATTERN,
  PHONE_PATTERN,
  MIN_PASSWORD_LENGTH,
  CODE_EXPIRE_SECONDS
}
