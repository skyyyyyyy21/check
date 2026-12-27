// 文件说明：预约状态：缓存当前用户的预约记录
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Reservation } from '@/types'

export const useReservationStore = defineStore('reservation', () => {
  const list = ref<Reservation[]>([])

  function setList(value: Reservation[]) {
    list.value = value
  }

  function add(item: Reservation) {
    list.value = [item, ...list.value]
  }

  function updateStatus(id: string, status: Reservation['status']) {
    const target = list.value.find((item) => item.id === id)
    if (target) target.status = status
  }

  return { list, setList, add, updateStatus }
})
