<script setup lang="ts">
import { useShopStore } from '@/stores/shop'
defineProps<{ id: string; name: string }>()
const shop = useShopStore()
</script>
<template>
    <button
        class="circle"
        :aria-label="'Избранное — ' + name"
        :aria-pressed="shop.favorites.includes(id)"
        @click="shop.toggleFavorite(id)"
    >
        <img src="@/assets/icons/heart.svg" alt="" />
    </button>
</template>
