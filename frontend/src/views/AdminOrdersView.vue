<script setup lang="ts">
import { ref, watch } from 'vue'
import AdminNav from '@/components/AdminNav.vue'
import { formatPrice } from '@/price'
import { ApiService, productImageUrl, sessionUserId } from '@/api/api.service'
import type { AdminOrder, OrderDetails } from '@/types/data.types'

const props = defineProps<{ admin?: boolean }>()
const orders = ref<(OrderDetails | AdminOrder)[]>([])
const loading = ref(false)
const loadError = ref(false)
const deletingId = ref<string | null>(null)
const deleteErrorId = ref<string | null>(null)
const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
let requestId = 0

async function loadOrders() {
    // Одна страница обслуживает два маршрута. Показываем результат только последнего запроса.
    const currentRequest = ++requestId
    orders.value = []
    deletingId.value = null
    deleteErrorId.value = null
    loadError.value = false
    loading.value = !!sessionUserId.value
    if (!sessionUserId.value) return

    try {
        const response = props.admin
            ? await ApiService.get<AdminOrder[]>('/admin/orders')
            : await ApiService.get<OrderDetails[]>('/orders')
        if (currentRequest === requestId) orders.value = response.data
    } catch {
        if (currentRequest === requestId) loadError.value = true
    } finally {
        if (currentRequest === requestId) loading.value = false
    }
}

async function deleteOrder(id: string) {
    if (!props.admin || !sessionUserId.value || deletingId.value !== null) return
    if (!window.confirm(`Удалить заказ № ${id}? Он исчезнет и у покупателя. Отменить удаление нельзя.`)) return

    const currentRequest = requestId
    deletingId.value = id
    deleteErrorId.value = null
    try {
        await ApiService.delete<void>(`/admin/orders/${id}`)
        // Пока сервер удалял заказ, на странице мог открыться список другого аккаунта.
        if (currentRequest === requestId) orders.value = orders.value.filter(order => order.id !== id)
    } catch {
        if (currentRequest === requestId) deleteErrorId.value = id
    } finally {
        if (currentRequest === requestId) deletingId.value = null
    }
}

watch([() => props.admin, sessionUserId], loadOrders, { immediate: true })
</script>
<template>
    <AdminNav v-if="admin" />
    <div v-else class="row heading">
        <h1>Мои заказы</h1>
        <RouterLink class="link" to="/account">В аккаунт</RouterLink>
    </div>
    <p v-if="loading">Загрузка заказов…</p>
    <div v-else-if="!sessionUserId" class="empty">
        <h2>Войдите, чтобы увидеть заказы</h2>
        <RouterLink class="btn" :to="admin ? '/admin/login' : '/login?redirect=/orders'">Войти</RouterLink>
    </div>
    <div v-else-if="loadError" class="row panel" role="alert">
        <span>Не удалось загрузить заказы.</span>
        <button class="link" @click="loadOrders">Повторить</button>
    </div>
    <div v-else-if="!orders.length" class="empty">
        <h2>Заказов пока нет</h2>
        <RouterLink v-if="!admin" class="btn" to="/catalog">Перейти в каталог</RouterLink>
    </div>
    <div v-else class="orders">
        <section v-for="order in orders" :key="order.id" class="panel">
            <div class="row">
                <h2>Заказ № {{ order.id }}</h2>
                <strong>{{ formatPrice(order.total_price) }}</strong>
            </div>
            <div class="row review">
                <span>
                    <time v-if="order.createdAt" :datetime="order.createdAt">
                        {{ dateFormat.format(new Date(order.createdAt)) }}
                    </time>
                    <template v-if="admin && 'user' in order">
                        {{ order.createdAt ? ' · ' : '' }}{{ order.user.username }}
                    </template>
                </span>
                <button
                    v-if="admin"
                    type="button"
                    class="link remove"
                    :disabled="deletingId !== null"
                    :aria-label="'Удалить заказ № ' + order.id"
                    @click="deleteOrder(order.id)"
                >
                    {{ deletingId === order.id ? 'Удаление…' : 'Удалить заказ' }}
                </button>
                <span v-else class="status">Оформлен</span>
            </div>
            <p v-if="admin && deleteErrorId === order.id" role="alert">
                Не удалось удалить заказ № {{ order.id }}. Попробуйте ещё раз.
            </p>
            <div v-for="item in order.items" :key="item.product_id" class="line">
                <img class="thumbnail" :src="productImageUrl(item.product.product_image)" alt="" />
                <RouterLink class="link" :to="'/catalog/' + item.product_id">
                    {{ item.product.product_name }}
                </RouterLink>
                <span>{{ item.quantity }} шт.</span>
            </div>
        </section>
    </div>
</template>

<style scoped>
.orders {
    display: grid;
    gap: 24px;
}
.row {
    flex-wrap: wrap;
    gap: 12px;
}
.review {
    color: var(--muted);
    padding: 12px 0 18px;
}
.status {
    background: var(--light);
    border-radius: var(--pill);
    color: var(--green);
    font-size: 14px;
    padding: 7px 14px;
}
.line:last-child {
    border: none;
    padding-bottom: 0;
}
.thumbnail {
    aspect-ratio: 1;
    object-fit: cover;
}
.link {
    overflow-wrap: anywhere;
}
.remove,
[role='alert'] {
    color: #983b31;
}
.remove:disabled {
    opacity: 0.6;
    cursor: wait;
}
</style>
