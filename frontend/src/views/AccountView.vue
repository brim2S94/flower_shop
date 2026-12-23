<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { sessionRole } from '@/api/api.service'
import { useShopStore } from '@/stores/shop'

const router = useRouter()
const shop = useShopStore()
const loggingOut = ref(false)
const errorMessage = ref('')

async function logout() {
    if (loggingOut.value) return
    loggingOut.value = true
    try {
        await shop.logout()
        await router.replace('/')
    } catch {
        errorMessage.value = 'Не удалось выйти из аккаунта.'
    } finally {
        loggingOut.value = false
    }
}
</script>

<template>
    <section class="detail">
        <img class="photo" src="@/assets/products/powder.png" alt="Букет «Пудра»" />
        <div>
            <h1>Вы уже вошли</h1>
            <p>Выберите, куда перейти.</p>
            <div class="actions">
                <RouterLink class="btn" to="/orders">Мои заказы</RouterLink>
                <RouterLink v-if="sessionRole === 'admin'" class="btn" to="/admin/products">
                    В админ-панель
                </RouterLink>
                <RouterLink class="link" to="/catalog">Каталог</RouterLink>
                <RouterLink class="link" to="/cart">Корзина</RouterLink>
                <RouterLink class="link" to="/favorites">Избранное</RouterLink>
            </div>
            <button class="link" :disabled="loggingOut" @click="logout">Выйти из аккаунта</button>
            <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
        </div>
    </section>
</template>

<style scoped>
.actions {
    flex-wrap: wrap;
}
</style>
