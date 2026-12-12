<script setup lang="ts">
import QuantitySteps from '@/components/QuantitySteps.vue'
import OrderSummary from '@/components/OrderSummary.vue'
import { useShopStore } from '@/stores/shop'
import { formatPrice } from '@/price'
const shop = useShopStore()
</script>
<template>
    <h1>Корзина</h1>
    <div v-if="shop.count" class="split">
        <div>
            <div v-for="item in shop.cart" :key="item.id" class="line">
                <img class="thumbnail" :src="item.image" alt="" />
                <RouterLink :to="'/catalog/' + item.id">{{ item.name }}</RouterLink>
                <QuantitySteps :id="item.id" />
                <strong>{{ formatPrice(item.price * item.quantity) }}</strong>
                <button aria-label="Удалить" @click="shop.quantities[item.id] = 0">
                    <img src="@/assets/icons/close.svg" alt="" />
                </button>
            </div>
        </div>
        <OrderSummary><RouterLink to="/checkout" class="btn">Оформить заказ</RouterLink></OrderSummary>
    </div>
    <div v-else class="empty">
        <h2>Корзина пуста</h2>
        <RouterLink to="/catalog" class="btn">Перейти в каталог</RouterLink>
    </div>
</template>
