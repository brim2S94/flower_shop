<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useShopStore } from '@/stores/shop'
import AdminNav from '@/components/AdminNav.vue'
import { formatPrice } from '@/price'
import { ApiService, productImageUrl, sessionUserId } from '@/api/api.service'
import type { AdminOrder, OrderDetails } from '@/types/data.types'

const props = defineProps<{ admin?: boolean }>()
const shop = useShopStore()
const action = computed(() => props.admin ? 'Удалить заказ' : 'Отменить заказ')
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
        const data = props.admin
            ? (await ApiService.get<AdminOrder[]>('/admin/orders')).data
            : await shop.loadMyOrders()
        if (currentRequest === requestId) orders.value = data
    } catch {
        if (currentRequest === requestId) loadError.value = true
    } finally {
        if (currentRequest === requestId) loading.value = false
    }
}

async function deleteOrder(id: string) {
    if (!sessionUserId.value || deletingId.value !== null) return
    const warning = props.admin
        ? 'Он исчезнет и у покупателя. Отменить удаление нельзя.'
        : 'Заказ исчезнет у вас и у магазина. Восстановить его нельзя.'
    if (!window.confirm(`${action.value} № ${id}? ${warning}`)) return

    const currentRequest = requestId
    deletingId.value = id
    deleteErrorId.value = null
    try {
        await ApiService.delete<void>(props.admin ? `/admin/orders/${id}` : `/orders/${id}`)
        // Пока сервер удалял заказ, на странице мог открыться список другого аккаунта.
        if (currentRequest !== requestId) return
        const order = orders.value.find(item => item.id === id)
        orders.value = orders.value.filter(item => item.id !== id)
        if (!props.admin) shop.orderCount = orders.value.length
        else if (order && 'user_id' in order && order.user_id === sessionUserId.value) shop.refreshOrderCount()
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
        <h1>Мои заказы<span v-if="sessionUserId && !loading && !loadError"> ({{ orders.length }})</span></h1>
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
                <span v-if="!admin" class="status">Оформлен</span>
                <button
                    type="button"
                    class="link remove"
                    :disabled="deletingId !== null"
                    :aria-label="action + ' № ' + order.id"
                    @click="deleteOrder(order.id)"
                >
                    {{ deletingId === order.id ? (admin ? 'Удаление…' : 'Отмена…') : action }}
                </button>
            </div>
            <p v-if="deleteErrorId === order.id" role="alert">
                Не удалось {{ admin ? 'удалить' : 'отменить' }} заказ № {{ order.id }}. Попробуйте ещё раз.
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
    margin-left: auto;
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
