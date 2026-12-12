<script setup lang="ts">
import AdminNav from '@/components/AdminNav.vue'
import { products } from '@/mocks/products'
import { formatPrice } from '@/price'
</script>
<template>
    <AdminNav />
    <div class="split">
        <div>
            <div v-for="item in products" :key="item.id" class="line">
                <img class="thumbnail" :src="item.image" alt="" />
                <span>{{ item.name }}</span>
                <strong>{{ formatPrice(item.price) }}</strong>
                <button class="link" disabled>Изменить</button>
            </div>
        </div>
        <button class="btn" disabled>+ Добавить букет</button>
    </div>
</template>
