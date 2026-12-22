<template>
    <h1>Помощь</h1>
    <div class="split help">
        <section class="panel">
            <h2>Как оформить заказ</h2>
            <ol>
                <li>
                    <h3>Выберите букет</h3>
                    <p>Откройте понравившийся букет в <RouterLink to="/catalog">каталоге</RouterLink> и нажмите «В корзину».</p>
                </li>
                <li>
                    <h3>Проверьте корзину</h3>
                    <p>
                        В <RouterLink to="/cart">корзине</RouterLink> измените количество кнопками «+» и «−».
                        Проверьте сумму и нажмите «Оформить заказ».
                    </p>
                </li>
                <li>
                    <h3>Подтвердите заказ</h3>
                    <p>
                        Если сайт предложит войти, введите почту и пароль. Нажмите «Подтвердить заказ».
                        На экране появится номер заказа. Сохраните его для самовывоза.
                    </p>
                </li>
            </ol>
            <RouterLink to="/catalog" class="btn">Перейти в каталог</RouterLink>
        </section>
        <section>
            <h2>Частые вопросы</h2>
            <details open>
                <summary>Как войти или создать аккаунт?</summary>
                <p>
                    Нажмите на значок профиля или откройте <RouterLink to="/account">аккаунт</RouterLink>.
                    Введите почту и пароль и нажмите «Войти».
                </p>
                <p>
                    Если вы здесь впервые, нажмите «Зарегистрироваться» под формой. Укажите имя, почту и пароль.
                    После регистрации ещё раз введите пароль и нажмите «Войти».
                </p>
            </details>
            <details>
                <summary>Где посмотреть заказ?</summary>
                <p>
                    Нажмите на значок коробки вверху страницы или перейдите в
                    <RouterLink to="/orders">«Мои заказы»</RouterLink>. Войдите в тот же аккаунт, с которого сделали заказ.
                </p>
            </details>
            <details>
                <summary>Что делать, если при оформлении пропала связь?</summary>
                <p>
                    Когда связь восстановится, проверьте <RouterLink to="/orders">«Мои заказы»</RouterLink>.
                    Если заказ уже появился, повторять его не нужно. Если сомневаетесь, позвоните в магазин перед повторной отправкой.
                </p>
            </details>
            <details>
                <summary>Где забрать букет?</summary>
                <p>
                    Заказы можно забрать в магазине «Листва». Адрес, часы работы и телефон есть в разделе
                    <RouterLink to="/contacts">«Контакты»</RouterLink>. Время готовности уточните по телефону.
                </p>
            </details>
        </section>
    </div>
</template>

<style scoped>
.help {
    align-items: start;
    row-gap: 32px;
}
h2 {
    font-size: 32px;
    margin-bottom: 12px;
}
ol {
    padding-left: 24px;
    margin: 20px 0 24px;
}
li {
    padding-left: 8px;
}
li::marker {
    font: 22px var(--heading-font);
    color: var(--green);
}
li p {
    margin-top: 6px;
}
details {
    border-bottom: var(--border);
}
summary {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--gap);
    padding: 18px 0;
    cursor: pointer;
    font-size: 18px;
}
summary::-webkit-details-marker {
    display: none;
}
summary::after {
    content: '+';
    font-size: 24px;
    color: var(--green);
}
details[open] summary::after {
    content: '−';
}
details p {
    margin: 0 0 16px;
}
p a {
    color: var(--green);
    text-decoration: underline;
    text-underline-offset: 3px;
}
</style>
