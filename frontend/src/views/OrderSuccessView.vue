<script setup lang="ts">
import { useShopStore } from '@/stores/shop'
import { formatPrice } from '@/price'

const shop = useShopStore()
</script>

<template>
    <section class="detail">
        <img class="photo" src="@/assets/products/powder.png" alt="Букет «Пудра»" />
        <div>
            <p v-if="shop.lastOrder">Заказ № {{ shop.lastOrder.number }} · {{ formatPrice(shop.lastOrder.total) }}</p>
            <h1>Вы сделали заказ!</h1>
            <p>Спасибо, что выбрали «Листву».</p>
            <div class="actions">
                <RouterLink class="btn" to="/catalog">
                    В каталог
                    <img src="@/assets/icons/arrow.svg" alt="" />
                </RouterLink>
                <RouterLink class="link" to="/orders">Мои заказы</RouterLink>
                <RouterLink class="link" to="/">На главную</RouterLink>
            </div>
        </div>
    </section>
</template>

<style scoped>
.actions {
    flex-wrap: wrap;
}
</style>
