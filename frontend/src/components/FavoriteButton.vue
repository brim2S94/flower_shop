<script setup lang="ts">
import type { Product } from '@/mocks/products'
import { useShopStore } from '@/stores/shop'
defineProps<{ product: Product }>()
const shop = useShopStore()
</script>
<template>
    <button
        class="circle"
        :aria-label="'Избранное — ' + product.name"
        :aria-pressed="shop.favorites.includes(product.id)"
        @click="shop.toggleFavorite(product.id)"
    >
        <img src="@/assets/icons/heart.svg" alt="" />
    </button>
</template>
