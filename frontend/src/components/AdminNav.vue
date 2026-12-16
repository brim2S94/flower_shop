<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useShopStore } from '@/stores/shop'

const router = useRouter()
const shop = useShopStore()
const loggingOut = ref(false)
const errorMessage = ref('')

async function handleLogout() {
    if (loggingOut.value) return
    loggingOut.value = true
    try {
        await shop.logout()
        await router.replace('/admin/login')
    } catch {
        errorMessage.value = 'Не удалось выйти из аккаунта.'
    } finally {
        loggingOut.value = false
    }
}
</script>
<template>
    <div class="row heading">
        <h1>{{ $route.meta.title }}</h1>
        <button class="link" :disabled="loggingOut" @click="handleLogout">Выйти</button>
    </div>
    <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
    <div class="filters">
        <RouterLink to="/admin/products">Букеты</RouterLink>
        <RouterLink to="/admin/orders">Заказы</RouterLink>
    </div>
</template>
