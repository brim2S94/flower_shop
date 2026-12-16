<script setup lang="ts">
import { useShopStore } from '@/stores/shop'
defineProps<{ id: string }>()
const shop = useShopStore()
</script>
<template>
    <div class="steps">
        <button aria-label="Уменьшить" :disabled="shop.cartLocked" @click="shop.changeQuantity(id, -1)">−</button>
        {{ shop.quantities[id] }}
        <button aria-label="Увеличить" :disabled="shop.cartLocked" @click="shop.changeQuantity(id, 1)">+</button>
    </div>
</template>
<style scoped>
.steps {
    display: flex;
    align-items: center;
    border-radius: var(--pill);
    gap: 2px;
    background: var(--light);
}
button {
    width: 34px;
    height: 38px;
    font-size: 19px;
}
@media (max-width: 720px) {
    button {
        width: 24px;
    }
}
</style>
