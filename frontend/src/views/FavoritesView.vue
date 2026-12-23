<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import ProductGrid from '@/components/ProductGrid.vue'
import { ApiService } from '@/api/api.service'
import type { Product } from '@/types/data.types'
import { useShopStore } from '@/stores/shop'
const shop = useShopStore()
const products = ref<Product[]>([])
const favorites = computed(() => products.value.filter(item => shop.favorites.includes(item.product_id)))

onMounted(async () => {
    try {
        const response = await ApiService.get<Product[]>('/products')
        products.value = response.data
        shop.reconcileFavorites(products.value)
    } catch (error) {
        console.error('Failed to fetch products:', error)
    }
})
</script>
<template>
    <h1>Избранное</h1>
    <ProductGrid v-if="favorites.length" :products="favorites" />
    <div v-else class="empty">
        <h2>В избранном пока пусто</h2>
        <RouterLink to="/catalog" class="btn">Перейти в каталог</RouterLink>
    </div>
</template>
