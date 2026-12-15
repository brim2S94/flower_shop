<script setup lang="ts">
import ProductGrid from '@/components/ProductGrid.vue'
import { onMounted, ref } from 'vue'
import type { Product } from '@/types/data.types'
import { useShopStore } from '@/stores/shop'

const shop = useShopStore()
const products = ref<Product[]>([])
const loading = ref(true)
const loadError = ref(false)

onMounted(async () => {
    try {
        products.value = (await shop.loadProducts()).slice(0, 4)
    } catch (error) {
        loadError.value = true
        console.error('Failed to fetch products:', error)
    } finally {
        loading.value = false
    }
})
</script>
<template>
    <section class="hero">
        <div class="location">
            <img src="@/assets/icons/pin.svg" alt="" />
            Доставка по Воронежу
        </div>
        <h1>
            Цветы для
            <br />
            любимых
        </h1>
        <RouterLink to="/catalog" class="btn">
            Перейти в каталог
            <img src="@/assets/icons/arrow.svg" alt="" />
        </RouterLink>
    </section>
    <div class="row heading">
        <h2>Популярные букеты</h2>
        <RouterLink to="/catalog" class="link">
            Весь каталог
            <img src="@/assets/icons/arrow.svg" alt="" />
        </RouterLink>
    </div>
    <p v-if="loading">Загрузка букетов…</p>
    <p v-else-if="loadError">Не удалось загрузить букеты.</p>
    <ProductGrid v-else :products="products" />
</template>
<style scoped>
.hero {
    background:
        linear-gradient(90deg, #ebf1dfed, #eaf1deaa 27%, transparent 55%),
        url('@/assets/hero.png') center/cover;
    border-radius: 24px;
    padding: 4.6% 6%;
    display: flex;
    align-items: start;
    flex-direction: column;
    justify-content: center;
    min-height: 380px;
    margin-bottom: 48px;
}
.location {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 15px;
}
.location img {
    width: 18px;
}
h1 {
    font-size: clamp(62px, 6.1vw, 86px);
    line-height: 0.98;
    margin: 21px 0 32px;
}
@media (max-width: 900px) {
    .hero {
        min-height: 330px;
    }
}
@media (max-width: 720px) {
    .hero {
        min-height: 365px;
        background-position: 60% center;
        background-image: linear-gradient(95deg, #eef3e5f5, #eef3e592 54%, transparent 85%), url('@/assets/hero.png');
        border-radius: 16px;
        margin-bottom: 32px;
    }
    h1 {
        font-size: 49px;
    }
    .location {
        font-size: 13px;
    }
}
</style>
