import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { products } from '@/mocks/products'

export const useShopStore = defineStore('shop', () => {
    const favorites = ref<string[]>([])
    const quantities = ref<Record<string, number>>({ powder: 1, morning: 2 })
    const cart = computed(() =>
        products
            .map(product => ({
                ...product,
                quantity: quantities.value[product.id] ?? 0,
            }))
            .filter(item => item.quantity > 0)
    )
    const count = computed(() => cart.value.reduce((sum, item) => sum + item.quantity, 0))
    const total = computed(() => cart.value.reduce((sum, item) => sum + item.price * item.quantity, 0))
    const lastOrder = ref<{ number: number; method: string; total: number }>()

    function placeOrder(method: string) {
        if (!count.value) return
        lastOrder.value = { number: (lastOrder.value?.number ?? 102) + 1, method, total: total.value }
        quantities.value = {}
    }

    function toggleFavorite(id: string) {
        if (favorites.value.includes(id)) favorites.value = favorites.value.filter(item => item !== id)
        else favorites.value.push(id)
    }

    function changeQuantity(id: string, delta: number) {
        quantities.value[id] = Math.max(0, (quantities.value[id] ?? 0) + delta)
    }

    return { favorites, quantities, cart, count, total, lastOrder, placeOrder, toggleFavorite, changeQuantity }
})
