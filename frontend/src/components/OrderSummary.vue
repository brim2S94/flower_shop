<script setup lang="ts">
import { useShopStore } from '@/stores/shop'
import { formatPrice } from '@/price'
const shop = useShopStore()
</script>
<template>
    <aside>
        <h2>Ваш заказ</h2>
        <p v-for="item in shop.cart" :key="item.product_id" class="row">
            <span>{{ item.product_name }} × {{ item.quantity }}</span>
            {{ formatPrice(item.price * item.quantity) }}
        </p>
        <h3 class="row">
            Итого
            <span>{{ formatPrice(shop.total) }}</span>
        </h3>
        <slot />
    </aside>
</template>
