<script setup lang="ts">
import type { Product } from '@/mocks/products'
import { useShopStore } from '@/stores/shop'
import { formatPrice } from '@/price'
import QuantitySteps from '@/components/QuantitySteps.vue'
import FavoriteButton from '@/components/FavoriteButton.vue'

defineProps<{ products: Product[] }>()
const shop = useShopStore()
</script>
<template>
    <div class="grid">
        <article v-for="product in products" :key="product.id">
            <RouterLink :to="'/catalog/' + product.id">
                <img class="photo" :src="product.image" :alt="product.name" />
                <h3>{{ product.name }}</h3>
            </RouterLink>
            <FavoriteButton class="like" :product="product" />
            <div class="row">
                <strong>{{ formatPrice(product.price) }}</strong>
                <QuantitySteps v-if="shop.quantities[product.id]" :id="product.id" />
                <button
                    v-else
                    class="circle add"
                    :aria-label="'В корзину — ' + product.name"
                    @click="shop.changeQuantity(product.id, 1)"
                >
                    <img src="@/assets/icons/bag.svg" alt="" />
                </button>
            </div>
        </article>
    </div>
</template>
<style scoped>
article {
    position: relative;
}
.photo:hover {
    filter: brightness(0.95);
}
.like {
    position: absolute;
    top: 13px;
    right: 13px;
}
@media (max-width: 720px) {
    .like {
        top: 7px;
        right: 7px;
    }
}
@media (max-width: 360px) {
    .row {
        flex-wrap: wrap;
    }
}
</style>
