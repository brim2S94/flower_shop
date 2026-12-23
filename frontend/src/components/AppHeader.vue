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
            <RouterLink to="/help">Помощь</RouterLink>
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
            <RouterLink to="/orders" class="badge" aria-label="Мои заказы" title="Мои заказы" @click="open = false">
                <img src="@/assets/icons/orders.svg" alt="" />
                <small v-if="shop.orderCount">{{ shop.orderCount }}</small>
            </RouterLink>
            <RouterLink to="/account" class="badge" aria-label="Мой аккаунт" title="Мой аккаунт" @click="open = false">
                <img src="@/assets/icons/profile.svg" alt="" />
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
    font-size: 15px;
}
nav a {
    padding: 9px 0;
    border-bottom: 2px solid transparent;
}
nav .router-link-active {
    border-color: var(--green);
}
.actions {
    gap: 9px;
}
.badge,
.menu {
    width: 40px;
    height: 40px;
    border-radius: 50%;
}
.badge {
    position: relative;
    display: grid;
    place-items: center;
}
.badge:hover,
.badge.router-link-active,
.menu:hover {
    background: var(--light);
}
.badge img {
    width: 25px;
    height: 25px;
}
.badge small {
    position: absolute;
    top: 0;
    right: -2px;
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
        display: grid;
        place-items: center;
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
@media (max-width: 430px) {
    .actions {
        gap: 0;
    }
    .badge,
    .menu {
        width: min(10.5vw, 40px);
    }
    .brand {
        gap: 5px;
        font-size: 25px;
    }
    .brand img {
        width: 30px;
    }
}
</style>
