import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Order } from '@/types/order'
import * as orderApi from '@/api/order'

export const useOrderStore = defineStore('order', () => {
  const buyerOrders = ref<Order[]>([])
  const sellerOrders = ref<Order[]>([])
  const unreadCount = ref(0)

  async function fetchBuyerOrders() {
    buyerOrders.value = await orderApi.getBuyerOrders()
  }

  async function fetchSellerOrders() {
    sellerOrders.value = await orderApi.getSellerOrders()
  }

  async function createOrder(goodsId: string, remark?: string) {
    const order = await orderApi.createOrder(goodsId, remark)
    buyerOrders.value.unshift(order)
    return order
  }

  async function confirmOrder(orderId: string) {
    const order = await orderApi.updateOrderStatus(orderId, 'confirmed')
    updateLocalOrder(order)
    return order
  }

  async function cancelOrder(orderId: string) {
    const order = await orderApi.updateOrderStatus(orderId, 'cancelled')
    updateLocalOrder(order)
    return order
  }

  function updateLocalOrder(order: Order) {
    const bIdx = buyerOrders.value.findIndex((o) => o.id === order.id)
    if (bIdx !== -1) buyerOrders.value[bIdx] = order
    const sIdx = sellerOrders.value.findIndex((o) => o.id === order.id)
    if (sIdx !== -1) sellerOrders.value[sIdx] = order
  }

  return {
    buyerOrders,
    sellerOrders,
    unreadCount,
    fetchBuyerOrders,
    fetchSellerOrders,
    createOrder,
    confirmOrder,
    cancelOrder,
  }
})
