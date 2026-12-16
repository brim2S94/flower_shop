<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import ProductGrid from '@/components/ProductGrid.vue'
import { ApiService } from '@/api/api.service'
import type { Category, Product } from '@/types/data.types'

const search = ref('')
const category = ref('')
const categories = ref<Category[]>([])
const products = ref<Product[]>([])
const loading = ref(true)
const loadError = ref(false)

// Запускаем запросы после монтирования, чтобы Vue сразу показал загрузку без асинхронного setup.
onMounted(async () => {
    try {
        const [categoryResponse, productResponse] = await Promise.all([
            ApiService.get<Category[]>('/products/categories'),
            ApiService.get<Product[]>('/products'),
        ])
        categories.value = categoryResponse.data
        products.value = productResponse.data
    } catch (error) {
        loadError.value = true
        console.error('Failed to load catalog:', error)
    } finally {
        loading.value = false
    }
})

// Пустой ID означает «Все». При смене категории или строки поиска Vue пересчитывает список без запроса к API.
const filtered = computed(() =>
    products.value.filter(
        product =>
            (!category.value || category.value === String(product.category_id)) &&
            product.product_name.toLowerCase().includes(search.value.trim().toLowerCase())
    )
)
</script>
<template>
    <div class="row heading">
        <h1>Каталог</h1>
        <label class="search">
            <img src="@/assets/icons/search.svg" alt="" />
            <input v-model="search" type="search" placeholder="Поиск по каталогу" aria-label="Поиск" />
        </label>
    </div>
    <div class="filters">
        <button :class="{ active: !category }" :aria-pressed="!category" @click="category = ''">Все</button>
        <button
            v-for="item in categories"
            :key="item.id"
            :class="{ active: category === String(item.id) }"
            :aria-pressed="category === String(item.id)"
            @click="category = String(item.id)"
        >
            {{ item.category_name }}
        </button>
    </div>
    <p v-if="loading">Загрузка каталога…</p>
    <p v-else-if="loadError">Не удалось загрузить каталог</p>
    <ProductGrid v-else-if="filtered.length" :products="filtered" />
    <p v-else>Ничего не найдено</p>
</template>
<style scoped>
.search {
    display: flex;
    align-items: center;
    border: var(--border);
    border-radius: var(--pill);
    padding: 0 15px;
    gap: 0;
}
input {
    border: none;
    background: none;
    width: 210px;
}
</style>
