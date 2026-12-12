<template>
    <div class="row heading">
        <h1>{{ $route.meta.title }}</h1>
        <RouterLink class="link" to="/admin/login">Выйти</RouterLink>
    </div>
    <div class="filters">
        <RouterLink to="/admin/products">Букеты</RouterLink>
        <RouterLink to="/admin/orders">Заказы</RouterLink>
    </div>
</template>
