<script lang="ts" setup>
import { computed, ref, watch } from 'vue'
import { isAxiosError } from 'axios'
import { useRoute, useRouter } from 'vue-router'
import type { LoginCredentials, LoginResponse, RegisterCredentials, RegisterResponse } from '@/types/auth.types'
import { ApiService } from '@/api/api.service'
import { useShopStore } from '@/stores/shop'

const router = useRouter()
const route = useRoute()
const shop = useShopStore()
const isAdminLogin = computed(() => route.path === '/admin/login')
const registering = ref(false)
const username = ref('')
const email = ref('')
const password = ref('')
const errorMessage = ref('')
const successMessage = ref('')
const submitting = ref(false)

function setRegistration(enabled: boolean) {
    registering.value = enabled
    username.value = ''
    password.value = ''
    errorMessage.value = ''
    successMessage.value = ''
}

watch(isAdminLogin, () => setRegistration(false))

async function handleSubmit(): Promise<void> {
    if (submitting.value) return
    submitting.value = true
    errorMessage.value = ''
    successMessage.value = ''
    try {
        const credentials = { email: email.value.trim(), password: password.value }
        if (registering.value) {
            const response = await ApiService.post<RegisterResponse, RegisterCredentials>('/auth/register', {
                ...credentials,
                username: username.value.trim(),
            })
            // Регистрация создаёт аккаунт. Сессию сервер выдаст при отдельном входе.
            setRegistration(false)
            successMessage.value = response.data.message + '. Введите пароль, чтобы войти.'
            return
        }

        const adminLogin = isAdminLogin.value
        const response = await ApiService.post<LoginResponse, LoginCredentials>('/auth/login', credentials)
        if (adminLogin && response.data.role !== 'admin') {
            // Общий /auth/login уже создал сессию покупателя. Перед выходом магазин дождётся сохранения корзины.
            password.value = ''
            try {
                await shop.logout()
                errorMessage.value = 'У этого аккаунта нет прав администратора. Войдите с другой почтой.'
            } catch {
                errorMessage.value = 'Нет прав администратора. Не удалось завершить сеанс покупателя. Проверьте аккаунт.'
            }
            return
        }
        const destination = response.data.role === 'admin' ? '/admin/products' : '/account'
        const redirect = route.query.redirect
        await router.push(redirect === '/checkout' || redirect === '/orders' ? redirect : destination)
    } catch (error) {
        const response = isAxiosError<{ message: string }>(error) ? error.response : undefined
        if (response && [400, 401, 409].includes(response.status) && response.data?.message) {
            errorMessage.value = response.data.message
        } else {
            errorMessage.value = registering.value
                ? 'Не удалось создать аккаунт. Попробуйте ещё раз.'
                : 'Не удалось войти. Попробуйте ещё раз.'
        }
    } finally {
        submitting.value = false
    }
}
</script>

<template>
    <form class="panel login" @submit.prevent="handleSubmit">
        <h2 v-if="isAdminLogin">Вход администратора</h2>
        <h2 v-else>{{ registering ? 'Регистрация' : 'Вход в аккаунт' }}</h2>
        <p v-if="successMessage" role="status">{{ successMessage }}</p>
        <label v-if="registering">
            Имя пользователя
            <input v-model="username" autocomplete="username" :disabled="submitting" required />
        </label>
        <label>
            Электронная почта
            <input v-model="email" type="email" :autocomplete="registering ? 'email' : 'username'" :disabled="submitting" required />
        </label>
        <label>
            Пароль
            <input
                v-model="password"
                type="password"
                :autocomplete="registering ? 'new-password' : 'current-password'"
                :disabled="submitting"
                required
            />
        </label>
        <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
        <button type="submit" class="btn" :disabled="submitting">
            {{ registering ? 'Зарегистрироваться' : 'Войти' }}
        </button>
        <p v-if="!isAdminLogin">
            {{ registering ? 'Уже есть аккаунт?' : 'Нет аккаунта?' }}
            <button type="button" class="switch" :disabled="submitting" @click="setRegistration(!registering)">
                {{ registering ? 'Войти' : 'Зарегистрироваться' }}
            </button>
        </p>
    </form>
</template>

<style scoped>
.switch {
    color: var(--green);
    text-decoration: underline;
    text-underline-offset: 3px;
}
button:disabled {
    opacity: 0.65;
    cursor: wait;
}
</style>
