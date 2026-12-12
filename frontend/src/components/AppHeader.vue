<script setup lang="ts">
import { ref } from 'vue'
import { useShopStore } from '@/stores/shop'

const open = ref(false)
const shop = useShopStore()
</script>

<template>
    <header class="wrap row" @keydown.esc="open = false">
        <RouterLink class="brand" to="/" @click="open = false">
            <img src="@/assets/icons/logo.svg" alt="" />
            Листва
        </RouterLink>
        <nav :class="{ open }" @click="open = false">
            <RouterLink to="/">Главная</RouterLink>
            <RouterLink to="/catalog">Каталог</RouterLink>
            <RouterLink to="/guestbook">Гостевая книга</RouterLink>
            <RouterLink to="/contacts">Контакты</RouterLink>
        </nav>
        <div class="actions">
            <RouterLink to="/favorites" class="badge" aria-label="Избранное" @click="open = false">
                <img src="@/assets/icons/heart.svg" alt="" />
                <small v-if="shop.favorites.length">{{ shop.favorites.length }}</small>
            </RouterLink>
            <RouterLink to="/cart" class="badge" aria-label="Корзина" @click="open = false">
                <img src="@/assets/icons/bag.svg" alt="" />
                <small v-if="shop.count">{{ shop.count }}</small>
            </RouterLink>
            <button class="menu" aria-label="Меню" :aria-expanded="open" @click="open = !open">
                <img src="@/assets/icons/menu.svg" alt="" />
            </button>
        </div>
    </header>
</template>

<style scoped>
header {
    height: 92px;
    position: relative;
}
nav {
    display: flex;
    gap: 36px;
    margin-right: 5%;
    font-size: 15px;
}
nav a {
    padding: 9px 0;
    border-bottom: 2px solid transparent;
}
nav .router-link-active {
    border-color: var(--green);
}
.badge {
    position: relative;
}
.badge img {
    width: 25px;
    height: 25px;
}
.badge small {
    position: absolute;
    top: -7px;
    right: -9px;
    color: var(--white);
    background: var(--green);
    font-size: 11px;
    line-height: 18px;
    border-radius: var(--pill);
    min-width: 18px;
    text-align: center;
}
.menu {
    display: none;
}
@media (max-width: 900px) {
    nav {
        gap: 18px;
        margin: 0;
        font-size: 14px;
    }
}
@media (max-width: 760px) {
    header {
        height: 72px;
    }
    nav {
        display: none;
    }
    .menu {
        display: block;
    }
    nav.open {
        display: grid;
        position: absolute;
        top: 100%;
        background: var(--white);
        width: 100%;
        z-index: 4;
        padding: var(--gap);
        border: var(--border);
        border-radius: var(--radius);
    }
}
</style>
