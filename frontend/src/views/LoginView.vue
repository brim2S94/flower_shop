<template>
    <form class="panel login" @submit.prevent="$router.push('/admin/products')">
        <h2>Вход администратора</h2>
        <label>
            Логин
            <input autocomplete="off" />
        </label>
        <label>
            Пароль
            <input type="password" autocomplete="off" />
        </label>
        <button class="btn">Войти</button>
    </form>
</template>
