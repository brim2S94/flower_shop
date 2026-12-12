<template>
    <section class="detail">
        <img class="photo" src="@/assets/products/april.png" alt="Букет коралловых тюльпанов" />
        <div>
            <span class="code">404</span>
            <h1>Страница не найдена</h1>
            <p>Проверьте адрес или выберите букет в каталоге.</p>
            <div class="actions">
                <RouterLink class="btn" to="/catalog">
                    В каталог
                    <img src="@/assets/icons/arrow.svg" alt="" />
                </RouterLink>
                <RouterLink class="link" to="/">На главную</RouterLink>
            </div>
        </div>
    </section>
</template>

<style scoped>
.code {
    font: clamp(68px, 8vw, 112px) var(--heading-font);
    color: var(--green);
}
</style>
