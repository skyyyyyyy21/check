// 文件说明：模拟账号库：登录注册、验证码与临时存储
import { authConfig } from '@/config/auth'
import type { Account, UserProfile } from '@/types'
import { maskPhone } from '@/config/auth'
import { currentUser } from './data'

const STORAGE_KEY = 'lab-mock-accounts'
const ADMIN_USERNAME = 'admin'
const ADMIN_PASSWORD = 'admin123'
const ADMIN_PROFILE = {
  username: ADMIN_USERNAME,
  name: '实验室管理员',
  role: 'admin' as const
}

const SEED_ACCOUNT: Account = {
  studentId: '202401180032',
  password: '123456',
  phone: '13800138000',
  createdAt: '2026-01-01 09:00'
}

interface CodeRecord {
  code: string
  expiresAt: number
}

/** 验证码仅存内存，刷新后失效，符合一次性临时凭证语义 */
const codes = new Map<string, CodeRecord>()

function loadAccounts(): Account[] {
  try {
    const saved = uni.getStorageSync<Account[]>(STORAGE_KEY)
    if (Array.isArray(saved) && saved.length > 0) return saved
  } catch {
    // 忽略读取失败，使用种子账号
  }
  try {
    uni.setStorageSync(STORAGE_KEY, [SEED_ACCOUNT])
  } catch {
    // H5 隐私模式下可能写入失败，内存仍可运行
  }
  return [SEED_ACCOUNT]
}

let accounts: Account[] = loadAccounts()

function persist() {
  try {
    uni.setStorageSync(STORAGE_KEY, accounts)
  } catch {
    // 忽略写入失败
  }
}

function toProfile(account: Account): UserProfile {
  if (account.studentId === currentUser.studentId) {
    return { ...currentUser, phone: maskPhone(account.phone) }
  }
  return {
    id: account.studentId,
    name: '同学',
    studentId: account.studentId,
    college: '本校学生',
    avatarText: account.studentId.slice(-2),
    borrowCount: 0,
    creditScore: 100,
    phone: maskPhone(account.phone)
  }
}

export const accountDb = {
  findById(studentId: string) {
    return accounts.find((item) => item.studentId === studentId)
  },

  findByPhone(phone: string) {
    return accounts.find((item) => item.phone === phone)
  },

  create(studentId: string, password: string, phone: string) {
    const account: Account = {
      studentId,
      password,
      phone,
      createdAt: new Date().toLocaleString('zh-CN')
    }
    accounts.push(account)
    persist()
    return account
  },

  updatePassword(phone: string, password: string) {
    const account = this.findByPhone(phone)
    if (!account) return false
    account.password = password
    persist()
    return true
  },

  sendCode(phone: string): string {
    const code = String(
      Math.floor(10 ** (authConfig.codeLength - 1)) +
        Math.floor(Math.random() * 9 * 10 ** (authConfig.codeLength - 1))
    )
    codes.set(phone, {
      code,
      expiresAt: Date.now() + authConfig.codeExpireSeconds * 1000
    })
    return code
  },

  verifyAdmin(username: string, password: string): boolean {
    return username.trim() === ADMIN_USERNAME && String(password) === ADMIN_PASSWORD
  },

  adminProfile() {
    return { ...ADMIN_PROFILE }
  },

  verifyCode(phone: string, code: string): boolean {
    const record = codes.get(phone)
    if (!record) return false
    if (Date.now() > record.expiresAt) {
      codes.delete(phone)
      return false
    }
    if (record.code !== code.trim()) return false
    codes.delete(phone)
    return true
  },

  toProfile
}
