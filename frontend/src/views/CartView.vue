<script setup lang="ts">
import { onMounted, ref } from 'vue'
import QuantitySteps from '@/components/QuantitySteps.vue'
import OrderSummary from '@/components/OrderSummary.vue'
import { useShopStore } from '@/stores/shop'
import { productImageUrl } from '@/api/api.service'
import { formatPrice } from '@/price'
const shop = useShopStore()
const loading = ref(true)
const loadError = ref(false)

onMounted(async () => {
    try {
        await shop.loadProducts()
    } catch (error) {
        loadError.value = true
        console.error('Failed to load cart products:', error)
    } finally {
        loading.value = false
    }
})
</script>
<template>
    <h1>Корзина</h1>
    <p v-if="shop.removedUnavailable">Недоступные товары удалены из корзины.</p>
    <p v-if="loading || shop.cartBusy">Загрузка корзины…</p>
    <p v-else-if="shop.cartError === 'load'">Корзина будет доступна после повторной загрузки.</p>
    <p v-else-if="loadError">Не удалось загрузить товары корзины.</p>
    <div v-else-if="shop.cart.length" class="split">
        <div>
            <div v-for="item in shop.cart" :key="item.product_id" class="line">
                <img class="thumbnail" :src="productImageUrl(item.product_image)" alt="" />
                <RouterLink :to="'/catalog/' + item.product_id">{{ item.product_name }}</RouterLink>
                <QuantitySteps :id="item.product_id" />
                <strong>{{ formatPrice(item.price * item.quantity) }}</strong>
                <button aria-label="Удалить" @click="shop.removeFromCart(item.product_id)">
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
