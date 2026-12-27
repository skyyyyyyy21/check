// 文件说明：用户资料状态：登录后的个人信息
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { UserProfile } from '@/types'

export const useUserStore = defineStore('user', () => {
  const profile = ref<UserProfile | null>(null)
  const token = ref<string>('')

  function setProfile(value: UserProfile) {
    profile.value = value
  }

  function setToken(value: string) {
    token.value = value
    uni.setStorageSync('lab-token', value)
  }

  function clear() {
    profile.value = null
    token.value = ''
    uni.removeStorageSync('lab-token')
  }

  return { profile, token, setProfile, setToken, clear }
})
