import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Goods, GoodsQuery } from '@/types/goods'
import * as goodsApi from '@/api/goods'

export const useGoodsStore = defineStore('goods', () => {
  const list = ref<Goods[]>([])
  const currentGoods = ref<Goods | null>(null)
  const loading = ref(false)
  const hasMore = ref(true)

  async function fetchList(query: GoodsQuery = {}) {
    loading.value = true
    try {
      const res = await goodsApi.getGoodsList(query)
      if (query.page && query.page > 1) {
        list.value.push(...res.list)
      } else {
        list.value = res.list
      }
      hasMore.value = res.list.length >= (query.pageSize || 10)
      return res
    } finally {
      loading.value = false
    }
  }

  async function fetchDetail(id: string) {
    currentGoods.value = await goodsApi.getGoodsDetail(id)
    return currentGoods.value
  }

  function clearList() {
    list.value = []
    hasMore.value = true
  }

  return {
    list,
    currentGoods,
    loading,
    hasMore,
    fetchList,
    fetchDetail,
    clearList,
  }
})
