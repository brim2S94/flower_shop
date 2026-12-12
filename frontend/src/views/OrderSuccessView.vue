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
            <p v-if="shop.lastOrder?.method === 'Самовывоз'">
                Самовывоз · Воронеж, ул. Цветочная, 12
                <br />
                Ежедневно с 09:00 до 21:00
            </p>
            <p v-else-if="shop.lastOrder">Доставка по Воронежу. Флорист позвонит вам, чтобы уточнить время.</p>
            <p v-else>Спасибо, что выбрали «Листву».</p>
            <div class="actions">
                <RouterLink class="btn" to="/catalog">
                    В каталог
                    <img src="@/assets/icons/arrow.svg" alt="" />
                </RouterLink>
                <RouterLink class="link" to="/">На главную</RouterLink>
            </div>
            <small>Демо-режим. Заказ не отправлен в магазин.</small>
        </div>
    </section>
</template>
