<script setup lang="ts">
import { useShopStore } from '@/stores/shop'
import { productImageUrl } from '@/api/api.service'
import { formatPrice } from '@/price'
import QuantitySteps from '@/components/QuantitySteps.vue'
import FavoriteButton from '@/components/FavoriteButton.vue'
import type { Product } from '@/types/data.types'

defineProps<{ products: Product[] }>()

const shop = useShopStore()
</script>
<template>
    <div class="grid">
        <article v-for="product in products" :key="product.product_id">
            <RouterLink :to="'/catalog/' + product.product_id">
                <img class="photo" :src="productImageUrl(product.product_image)" :alt="product.product_name" />
                <h3>{{ product.product_name }}</h3>
            </RouterLink>
            <FavoriteButton class="like" :id="product.product_id" :name="product.product_name" />
            <div class="row">
                <strong>{{ formatPrice(product.price) }}</strong>
                <QuantitySteps v-if="shop.quantities[product.product_id]" :id="product.product_id" />
                <button
                    v-else
                    class="circle add"
                    :disabled="shop.cartLocked"
                    :aria-label="'В корзину — ' + product.product_name"
                    @click="shop.addToCart(product)"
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
