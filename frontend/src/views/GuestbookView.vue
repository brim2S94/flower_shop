<script setup lang="ts">
import { ref } from 'vue'
const submitted = ref(false)
</script>
<template>
    <h1>Гостевая книга</h1>
    <div class="split">
        <div>
            <section class="review">
                <strong>Анна</strong>
                <p>
                    Заказывала «Пудру» на день рождения мамы. Пионы раскрылись на следующий день, и букет стал ещё
                    пышнее!
                </p>
            </section>
            <section class="review">
                <strong>Илья</strong>
                <p>Забрал тюльпаны по дороге с работы. К назначенному времени всё было готово.</p>
            </section>
        </div>
        <form class="panel" @submit.prevent="submitted = true">
            <h2>Оставить отзыв</h2>
            <label>
                Имя
                <input required maxlength="45" />
            </label>
            <label>
                Ваш отзыв
                <textarea required maxlength="800" rows="4"></textarea>
            </label>
            <button class="btn">Добавить отзыв</button>
            <p v-if="submitted" role="status">Демо-режим. Отзыв не отправлен.</p>
        </form>
    </div>
</template>
