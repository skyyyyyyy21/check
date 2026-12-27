// 文件说明：页面筛选状态：在 Tab 页面之间传递首页联动筛选条件
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { EquipmentQuery } from '@/types'

export const useFilterStore = defineStore('filter', () => {
  const equipmentQuery = ref<EquipmentQuery>({})
  const reservationTab = ref('all')

  function setEquipmentQuery(query: EquipmentQuery) {
    equipmentQuery.value = { ...query }
  }

  function consumeEquipmentQuery(): EquipmentQuery {
    const query = { ...equipmentQuery.value }
    equipmentQuery.value = {}
    return query
  }

  function setReservationTab(tab: string) {
    reservationTab.value = tab
  }

  function consumeReservationTab(): string {
    const tab = reservationTab.value
    reservationTab.value = 'all'
    return tab
  }

  return {
    equipmentQuery,
    reservationTab,
    setEquipmentQuery,
    consumeEquipmentQuery,
    setReservationTab,
    consumeReservationTab
  }
})
