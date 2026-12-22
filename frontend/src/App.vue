<script setup lang="ts">
import AppLayout from './layouts/AppLayout.vue' // Шапка, навигация и подвал магазина.
</script>

<template>
    <AppLayout>
        <!-- При переходе по ссылке Vue Router меняет компонент внутри общего макета. -->
        <RouterView />
    </AppLayout>
</template>
