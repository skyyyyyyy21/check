// 文件说明：登录状态：学号与手机号的临时记忆，区分学生与管理员角色
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { AdminProfile } from '@/types'

const STUDENT_ID_KEY = 'lab-auth-student-id'
const PHONE_KEY = 'lab-auth-phone'
const ROLE_KEY = 'lab-auth-role'
const ADMIN_KEY = 'lab-auth-admin'

/** 临时登录态：保存在本地缓存，退出登录后立即清除 */
export const useAuthStore = defineStore('auth', () => {
  const studentId = ref('')
  const phone = ref('')
  const role = ref<'student' | 'admin' | ''>('')
  const admin = ref<AdminProfile | null>(null)
  const isLogged = computed(
    () => role.value !== '' && (studentId.value !== '' || admin.value !== null)
  )
  const isStudent = computed(() => role.value === 'student')
  const isAdmin = computed(() => role.value === 'admin')

  function restore() {
    try {
      role.value = (uni.getStorageSync<string>(ROLE_KEY) as 'student' | 'admin' | '') || ''
      studentId.value = uni.getStorageSync<string>(STUDENT_ID_KEY) || ''
      phone.value = uni.getStorageSync<string>(PHONE_KEY) || ''
      admin.value = uni.getStorageSync<AdminProfile | null>(ADMIN_KEY) || null
    } catch {
      studentId.value = ''
      phone.value = ''
      role.value = ''
      admin.value = null
    }
  }

  function signIn(id: string, phoneNumber: string) {
    role.value = 'student'
    studentId.value = id
    phone.value = phoneNumber
    admin.value = null
    uni.setStorageSync(ROLE_KEY, 'student')
    uni.setStorageSync(STUDENT_ID_KEY, id)
    uni.setStorageSync(PHONE_KEY, phoneNumber)
  }

  function signInAdmin(profile: AdminProfile) {
    role.value = 'admin'
    studentId.value = ''
    phone.value = ''
    admin.value = profile
    uni.setStorageSync(ROLE_KEY, 'admin')
    uni.setStorageSync(ADMIN_KEY, profile)
  }

  function signOut() {
    studentId.value = ''
    phone.value = ''
    role.value = ''
    admin.value = null
    uni.removeStorageSync(ROLE_KEY)
    uni.removeStorageSync(STUDENT_ID_KEY)
    uni.removeStorageSync(PHONE_KEY)
    uni.removeStorageSync(ADMIN_KEY)
  }

  return {
    studentId,
    phone,
    role,
    admin,
    isLogged,
    isStudent,
    isAdmin,
    restore,
    signIn,
    signInAdmin,
    signOut
  }
})
