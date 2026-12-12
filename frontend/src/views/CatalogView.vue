<script setup lang="ts">
import { computed, ref } from 'vue'
import ProductGrid from '@/components/ProductGrid.vue'
import { products } from '@/mocks/products'

const search = ref('')
const category = ref('Все')
const categories = ['Все', ...new Set(products.map(product => product.category))]
const filtered = computed(() =>
    products.filter(
        product =>
            (category.value === 'Все' || category.value === product.category) &&
            product.name.toLowerCase().includes(search.value.trim().toLowerCase())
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
        <button
            v-for="name in categories"
            :key="name"
            :class="{ active: category === name }"
            :aria-pressed="category === name"
            @click="category = name"
        >
            {{ name }}
        </button>
    </div>
    <ProductGrid v-if="filtered.length" :products="filtered" />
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
