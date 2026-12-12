<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import OrderSummary from '@/components/OrderSummary.vue'
import { useShopStore } from '@/stores/shop'
const shop = useShopStore()
const method = ref('Самовывоз')
const router = useRouter()

function submitOrder() {
    shop.placeOrder(method.value)
    router.replace('/order-success')
}
</script>
<template>
    <h1>Оформление заказа</h1>
    <div v-if="shop.count" class="split">
        <form id="checkout" @submit.prevent="submitOrder">
            <h2>Получатель</h2>
            <label>
                Имя
                <input required autocomplete="name" />
            </label>
            <label>
                Телефон
                <input type="tel" placeholder="+7 900 000-00-00" autocomplete="tel" required />
            </label>
            <label>
                Способ получения
                <select v-model="method">
                    <option>Самовывоз</option>
                    <option>Доставка</option>
                </select>
            </label>
            <p v-if="method === 'Самовывоз'">Воронеж, ул. Цветочная, 12 · 09:00–21:00</p>
            <label v-else>
                Адрес доставки
                <input required autocomplete="street-address" />
            </label>
        </form>
        <OrderSummary>
            <button class="btn" form="checkout">Подтвердить заказ</button>
        </OrderSummary>
    </div>
    <RouterLink v-else to="/catalog">Корзина пуста. Перейти в каталог</RouterLink>
</template>
