<script setup lang="ts">
import { computed } from 'vue'
import ProductGrid from '@/components/ProductGrid.vue'
import { products } from '@/mocks/products'
import { useShopStore } from '@/stores/shop'
const shop = useShopStore()
const favorites = computed(() => products.filter(item => shop.favorites.includes(item.id)))
</script>
<template>
    <h1>Избранное</h1>
    <ProductGrid v-if="favorites.length" :products="favorites" />
    <div v-else class="empty">
        <h2>В избранном пока пусто</h2>
        <RouterLink to="/catalog" class="btn">Перейти в каталог</RouterLink>
    </div>
</template>
