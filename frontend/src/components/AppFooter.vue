<script setup lang="ts">
import { sessionRole } from '@/api/api.service'
</script>

<template>
    <footer v-if="$route.path === '/'" class="home-footer">
        <div class="wrap foot-grid">
            <div>
                <RouterLink to="/" class="brand">
                    <img src="@/assets/icons/logo.svg" alt="" />
                    Листва
                </RouterLink>
                <span>© 2026 Листва</span>
            </div>
            <div>
                <b>Магазин</b>
                <RouterLink to="/catalog">Каталог</RouterLink>
                <RouterLink to="/help">Помощь</RouterLink>
            </div>
            <div>
                <RouterLink to="/contacts"><b>Контакты</b></RouterLink>
                <span>Воронеж, ул. Цветочная, 12</span>
                <span>Ежедневно с 09:00 до 21:00</span>
            </div>
            <div>
                <b>Связаться с нами</b>
                <a href="mailto:hello@listva.example">hello@listva.example</a>
                <RouterLink to="/account">{{ sessionRole ? 'Мой аккаунт' : 'Войти в аккаунт' }}</RouterLink>
                <RouterLink to="/admin/login">Администратор</RouterLink>
            </div>
        </div>
    </footer>
    <footer v-else>
        <div class="wrap row">
            <span>© Листва · Воронеж</span>
            <RouterLink to="/help">Помощь</RouterLink>
            <RouterLink to="/account">{{ sessionRole ? 'Мой аккаунт' : 'Войти в аккаунт' }}</RouterLink>
            <RouterLink to="/admin/login">Администратор</RouterLink>
        </div>
    </footer>
</template>

<style scoped>
footer {
    margin-top: 74px;
    border-top: var(--border);
    padding: 26px 0;
    color: var(--muted);
    font-size: 14px;
}
.home-footer {
    background: var(--light);
    color: var(--footer);
    margin-top: 56px;
    padding: 38px 0;
}
footer .row {
    flex-wrap: wrap;
}
.foot-grid {
    display: grid;
    grid-template-columns: 1.2fr 1fr 1.4fr 1fr;
    gap: 24px;
    line-height: 1.4;
}
.foot-grid > div {
    display: grid;
    gap: 9px;
    justify-items: start;
    align-content: start;
}
.foot-grid b,
.brand {
    color: var(--ink);
}
.foot-grid b {
    font-size: 16px;
}
.brand {
    font-size: 30px;
}
.foot-grid a:hover {
    text-decoration: underline;
}
@media (max-width: 900px) {
    .foot-grid {
        grid-template-columns: 1fr 1fr;
        gap: 25px 14px;
    }
}
@media (max-width: 500px) {
    .foot-grid {
        grid-template-columns: 1fr;
        font-size: 15px;
    }
    .home-footer {
        margin-top: 32px;
        padding: 25px 0;
    }
}
</style>
