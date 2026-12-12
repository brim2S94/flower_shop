<script setup lang="ts">
import AdminNav from '@/components/AdminNav.vue'
import { formatPrice } from '@/price'
const orders = [
    { id: 102, total: 4590, customer: 'Анна', items: 'Пудра × 1' },
    { id: 101, total: 3580, customer: 'Илья', items: 'Весеннее утро × 2' },
]
</script>
<template>
    <AdminNav />
    <section v-for="order in orders" :key="order.id" class="review">
        <div class="row">
            <strong>№ {{ order.id }} · {{ formatPrice(order.total) }}</strong>
            <select aria-label="Статус заказа">
                <option>Новый</option>
                <option>Собран</option>
                <option>Выдан</option>
                <option>Отменён</option>
            </select>
        </div>
        <p>
            {{ order.customer }} · Самовывоз
            <br />
            {{ order.items }}
        </p>
    </section>
</template>
