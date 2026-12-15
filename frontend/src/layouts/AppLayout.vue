<script setup lang="ts">
import AppHeader from '@/components/AppHeader.vue'
import AppFooter from '@/components/AppFooter.vue'
import { useShopStore } from '@/stores/shop'

const shop = useShopStore()
</script>

<template>
    <AppHeader />
    <main class="wrap">
        <div v-if="$route.path !== '/'" class="crumb">
            <RouterLink to="/">Главная</RouterLink>
            /
            <template v-if="$route.params.id">
                <RouterLink to="/catalog">Каталог</RouterLink>
                /
            </template>
            {{ $route.meta.title }}
        </div>
        <div v-if="shop.cartError" class="row panel" role="alert">
            <span v-if="shop.cartError === 'load'">Не удалось загрузить корзину.</span>
            <span v-else>Изменения в корзине не сохранены.</span>
            <button type="button" class="link" @click="shop.retryCart">Повторить</button>
        </div>
        <slot />
    </main>
    <AppFooter />
</template>

<style>
:root {
    --green: #226044;
    --ink: #193f2e;
    --light: #eff6ef;
    --white: #fff;
    --muted: #627969;
    --text: #506657;
    --footer: #395e49;
    --hover: #418357;
    --dark: #15462e;
    --panel: #f2f7f1;
    --border: 1px solid #dfe8df;
    --field-border: 1px solid #d5e0d6;
    --radius: 12px;
    --photo-radius: 17px;
    --pill: 40px;
    --gap: 16px;
    --heading-font: Georgia, serif;
    font-family: Arial, sans-serif;
    font-size: 16px;
    color: var(--ink);
}
* {
    box-sizing: border-box;
}
:is(body, h1, h2, h3, p) {
    margin: 0;
}
:is(a, button) {
    color: inherit;
    text-decoration: none;
    cursor: pointer;
}
:is(button, input, textarea, select) {
    font: inherit;
    color: inherit;
}
button {
    border: none;
    background: none;
    padding: 0;
}
:is(a, button):hover {
    color: var(--hover);
}
img {
    display: block;
}
.wrap {
    width: min(1180px, 89%);
    margin-inline: auto;
}
main {
    min-height: 65vh;
}

.brand,
h1,
h2,
h3 {
    font-family: var(--heading-font);
    font-weight: 400;
}
.brand {
    font-size: 34px;
    gap: 9px;
    letter-spacing: -1.4px;
}
.brand img {
    width: 37px;
}
h1 {
    font-size: clamp(36px, 4.2vw, 56px);
    letter-spacing: -0.04em;
    margin-bottom: 32px;
}
h2 {
    font-size: clamp(30px, 3.3vw, 44px);
    letter-spacing: -0.035em;
}
h3 {
    font-size: 25px;
    margin: 15px 0 5px;
}
strong {
    font-size: 18px;
    font-weight: 500;
    white-space: nowrap;
}
p {
    line-height: 1.55;
    color: var(--text);
    margin: 12px 0;
    overflow-wrap: anywhere;
}

:is(.actions, .row, .brand, .link, .btn, .filters, .line, .crumb) {
    display: flex;
    align-items: center;
}
.row,
.line {
    gap: var(--gap);
}
.row {
    justify-content: space-between;
}
.actions {
    gap: 24px;
}
.crumb {
    gap: 10px;
    color: var(--muted);
    font-size: 14px;
    margin: 28px 0;
    flex-wrap: wrap;
}
.heading {
    margin-bottom: 26px;
    flex-wrap: wrap;
}
.heading h1 {
    margin: 0;
}
.link {
    color: var(--green);
    gap: 10px;
}

.btn,
.filters > * {
    background: var(--green);
    border-radius: var(--pill);
    color: var(--white);
    justify-content: center;
    padding: 0 25px;
    min-height: 50px;
    font-weight: 500;
    gap: 22px;
}
.btn:hover,
.add:hover {
    background: var(--dark);
    color: var(--white);
}
.btn img,
.add:hover img,
.circle[aria-pressed='true'] img {
    filter: brightness(0) invert(1);
}
.filters {
    gap: 9px;
    flex-wrap: wrap;
    margin-bottom: 28px;
}
.filters > * {
    display: grid;
    place-items: center;
    background: var(--light);
    color: var(--green);
    font-size: 15px;
    min-height: 40px;
    padding: 0 19px;
}
.filters :is(.active, .router-link-active) {
    background: var(--green);
    color: var(--white);
}

.circle {
    background: var(--white);
    border-radius: 50%;
    width: 39px;
    height: 39px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
}
.circle img {
    width: 20px;
}
.add,
.detail .circle {
    background: var(--light);
}
.circle[aria-pressed='true'] {
    background: var(--green);
}

.grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 32px 22px;
}
.detail,
.split {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 7%;
    align-items: center;
}
.photo {
    width: 100%;
    border-radius: var(--photo-radius);
    aspect-ratio: 1;
    object-fit: cover;
}
.detail .photo {
    max-height: 490px;
}
.detail h1 {
    margin-bottom: var(--gap);
}
.detail h2,
.detail .actions {
    margin: 26px 0;
}
.split {
    grid-template-columns: 1.65fr 1fr;
    gap: 5%;
    align-items: start;
}

.panel,
aside,
.empty {
    background: var(--panel);
    border-radius: 20px;
    padding: 34px;
}
form,
aside {
    display: grid;
    gap: 19px;
}
:is(form, aside, .detail, .empty) h2 {
    font-size: 32px;
}
label {
    display: grid;
    gap: 9px;
    font-size: 15px;
}
:is(input, textarea, select) {
    border: var(--field-border);
    background: var(--white);
    padding: 13px;
    border-radius: 10px;
    width: 100%;
    min-width: 0;
}
.review select {
    width: auto;
}
form p,
aside p {
    margin: 0;
}
aside h3 {
    margin: 0;
    border-top: var(--border);
    padding-top: 20px;
}

.line,
.review {
    padding: 20px 0;
    border-bottom: var(--border);
}
.line .thumbnail {
    width: 88px;
    border-radius: var(--radius);
}
.line > :nth-child(2) {
    flex: 1;
}
.empty,
.login {
    max-width: 510px;
    margin: 50px auto;
    text-align: center;
}
.login label {
    text-align: left;
}
.empty a {
    display: inline-flex;
    margin-top: 22px;
}

@media (max-width: 900px) {
    .grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .split {
        grid-template-columns: 1fr;
        gap: 28px;
    }
    .brand {
        font-size: 27px;
    }
}
@media (max-width: 720px) {
    .wrap {
        width: 92%;
    }
    .btn {
        font-size: 15px;
        min-height: 46px;
        padding: 0 18px;
        gap: 10px;
    }
    .row {
        gap: 4px;
    }
    .heading {
        gap: 12px;
        margin-bottom: 18px;
    }
    h2 {
        font-size: 26px;
    }
    .link {
        font-size: 14px;
        gap: 4px;
    }
    .link img {
        width: 17px;
    }
    .grid {
        gap: 20px 12px;
    }
    .circle {
        width: 32px;
        height: 32px;
    }
    .circle img {
        width: 17px;
    }
    h3 {
        font-size: 20px;
    }
    strong {
        font-size: 15px;
    }
    .detail {
        grid-template-columns: 1fr;
        gap: var(--gap);
    }
    .line {
        flex-wrap: wrap;
        gap: 9px;
    }
    .line .thumbnail {
        width: 52px;
    }
    .panel,
    aside,
    .empty {
        padding: 20px;
    }
    .filters > * {
        font-size: 14px;
        padding: 0 12px;
    }
    .crumb {
        margin: 14px 0 23px;
        font-size: 13px;
    }
}
</style>
