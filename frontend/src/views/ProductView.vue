<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { products } from '@/mocks/products'
import { formatPrice } from '@/price'
import { useShopStore } from '@/stores/shop'
import FavoriteButton from '@/components/FavoriteButton.vue'
import NotFoundView from './NotFoundView.vue'

const route = useRoute()
const shop = useShopStore()
const product = computed(() => products.find(item => item.id === route.params.id))
</script>
<template>
    <div v-if="product" class="detail">
        <img class="photo" :src="product.image" :alt="product.name" />
        <div>
            <p>{{ product.category }}</p>
            <h1>{{ product.name }}</h1>
            <p>{{ product.description }}</p>
            <h2>{{ formatPrice(product.price) }}</h2>
            <div class="actions">
                <button class="btn" @click="shop.changeQuantity(product.id, 1)">
                    <img src="@/assets/icons/bag.svg" alt="" />
                    {{ shop.quantities[product.id] ? 'Добавить ещё' : 'В корзину' }}
                </button>
                <FavoriteButton :product="product" />
            </div>
            <RouterLink v-if="shop.quantities[product.id]" to="/cart" class="link">
                В корзине · {{ shop.quantities[product.id] }} шт.
                <img src="@/assets/icons/arrow.svg" alt="" />
            </RouterLink>
        </div>
    </div>
    <NotFoundView v-else />
</template>
