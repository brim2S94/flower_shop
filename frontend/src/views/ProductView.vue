<script setup lang="ts">
import { ref, watch } from 'vue'
import axios from 'axios'
import { useRoute } from 'vue-router'
import { formatPrice } from '@/price'
import { useShopStore } from '@/stores/shop'
import FavoriteButton from '@/components/FavoriteButton.vue'
import NotFoundView from './NotFoundView.vue'
import { ApiService, productImageUrl } from '@/api/api.service'
import type { Product } from '@/types/data.types'

const route = useRoute()
const shop = useShopStore()
const product = ref<Product | null>(null)
const loading = ref(true)
const loadError = ref(false)
let requestId = 0

// При переходе между товарами Vue может использовать тот же компонент. immediate запускает загрузку и при первом открытии.
watch(() => route.params.id, async id => {
    const currentRequest = ++requestId
    loading.value = true
    loadError.value = false
    product.value = null
    try {
        const response = await ApiService.get<Product>(`/products/${id}`)
        // Если пользователь уже открыл другой товар, запоздалый ответ не должен заменить его карточку.
        if (currentRequest === requestId) product.value = response.data
    } catch (error) {
        if (currentRequest === requestId && !(axios.isAxiosError(error) && error.response?.status === 404)) {
            loadError.value = true
        }
    } finally {
        if (currentRequest === requestId) loading.value = false
    }
}, { immediate: true })
</script>
<template>
    <p v-if="loading">Загрузка…</p>
    <p v-else-if="loadError">Не удалось загрузить товар.</p>
    <div v-else-if="product" class="detail">
        <img class="photo" :src="productImageUrl(product.product_image)" :alt="product.product_name" />
        <div>
            <p>{{ product.category?.category_name }}</p>
            <h1>{{ product.product_name }}</h1>
            <p>{{ product.product_description }}</p>
            <h2>{{ formatPrice(product.price) }}</h2>
            <div class="actions">
                <button class="btn" :disabled="shop.cartLocked" @click="shop.addToCart(product)">
                    <img src="@/assets/icons/bag.svg" alt="" />
                    {{ shop.quantities[product.product_id] ? 'Добавить ещё' : 'В корзину' }}
                </button>
                <FavoriteButton :id="product.product_id" :name="product.product_name" />
            </div>
            <RouterLink v-if="shop.quantities[product.product_id]" to="/cart" class="link">
                В корзине · {{ shop.quantities[product.product_id] }} шт.
                <img src="@/assets/icons/arrow.svg" alt="" />
            </RouterLink>
        </div>
    </div>
    <NotFoundView v-else />
</template>
