<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import OrderSummary from '@/components/OrderSummary.vue'
import { useShopStore } from '@/stores/shop'
import { sessionUserId } from '@/api/api.service'
const shop = useShopStore()
const router = useRouter()
const loading = ref(true)
const submitting = ref(false)
const errorMessage = ref('')

onMounted(async () => {
    try {
        await shop.loadProducts()
    } catch {
        errorMessage.value = 'Не удалось загрузить товары корзины.'
    } finally {
        loading.value = false
    }
})

async function submitOrder() {
    if (submitting.value) return
    submitting.value = true
    errorMessage.value = ''
    try {
        await shop.placeOrder()
        await router.replace('/order-success')
    } catch {
        errorMessage.value = 'Не удалось оформить заказ.'
    } finally {
        submitting.value = false
    }
}
</script>
<template>
    <h1>Оформление заказа</h1>
    <p v-if="loading || (shop.cartBusy && !submitting)">Загрузка корзины…</p>
    <RouterLink v-else-if="shop.cartError === 'load'" to="/cart">Вернуться в корзину</RouterLink>
    <RouterLink v-else-if="!sessionUserId && errorMessage" to="/login?redirect=/checkout" class="btn">
        Войти для оформления заказа
    </RouterLink>
    <div v-else-if="shop.cart.length" class="split">
        <div>
            <p>Проверьте состав заказа перед подтверждением.</p>
            <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
        </div>
        <OrderSummary>
            <RouterLink v-if="!sessionUserId" to="/login?redirect=/checkout" class="btn">
                Войти для оформления заказа
            </RouterLink>
            <button v-else class="btn" :disabled="submitting || !!shop.cartError" @click="submitOrder">
                {{ submitting ? 'Оформление…' : 'Подтвердить заказ' }}
            </button>
        </OrderSummary>
    </div>
    <p v-else-if="errorMessage" role="alert">{{ errorMessage }}</p>
    <RouterLink v-else to="/catalog">Корзина пуста. Перейти в каталог</RouterLink>
</template>
