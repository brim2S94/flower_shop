import { createRouter, createWebHistory } from 'vue-router' // Маршруты и история переходов браузера.
// Компоненты страниц, которые RouterView показывает по текущему адресу.
import HomeView from '@/views/HomeView.vue'
import CatalogView from '@/views/CatalogView.vue'
import ProductView from '@/views/ProductView.vue'
import FavoritesView from '@/views/FavoritesView.vue'
import CartView from '@/views/CartView.vue'
import CheckoutView from '@/views/CheckoutView.vue'
import OrderSuccessView from '@/views/OrderSuccessView.vue'
import NotFoundView from '@/views/NotFoundView.vue'
import ContactsView from '@/views/ContactsView.vue'
import HelpView from '@/views/HelpView.vue'
import LoginView from '@/views/LoginView.vue'
import AccountView from '@/views/AccountView.vue'
import { restoreSession, sessionRole } from '@/api/api.service' // Проверка входа и роли перед переходом.
import AdminProductsView from '@/views/AdminProductsView.vue'
import OrdersView from '@/views/AdminOrdersView.vue' // Общая страница заказов. Режим сотрудника задаёт параметр admin.

const router = createRouter({
    // При прямом открытии /catalog/1 сервер отдаёт index.html, а маршрут разбирает Vue.
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        { path: '/', component: HomeView, meta: { title: 'Главная' } },
        { path: '/catalog', component: CatalogView, meta: { title: 'Каталог' } },
        { path: '/catalog/:id', component: ProductView, meta: { title: 'Карточка букета' } },
        { path: '/favorites', component: FavoritesView, meta: { title: 'Избранное' } },
        { path: '/cart', component: CartView, meta: { title: 'Корзина' } },
        { path: '/checkout', component: CheckoutView, meta: { title: 'Оформление заказа' } },
        { path: '/order-success', component: OrderSuccessView, meta: { title: 'Заказ оформлен' } },
        { path: '/contacts', component: ContactsView, meta: { title: 'Контакты' } },
        { path: '/help', component: HelpView, meta: { title: 'Помощь' } },
        { path: '/login', component: LoginView, meta: { title: 'Вход' } },
        { path: '/account', component: AccountView, meta: { title: 'Аккаунт' } },
        { path: '/orders', component: OrdersView, meta: { title: 'Мои заказы' } },
        { path: '/admin/login', component: LoginView, meta: { title: 'Вход администратора' } },
        { path: '/admin/products', component: AdminProductsView, meta: { title: 'Управление букетами' } },
        { path: '/admin/orders', component: OrdersView, props: { admin: true }, meta: { title: 'Управление заказами' } },
        { path: '/admin', redirect: '/admin/login' },
        // Если подходящего маршрута нет, показываем страницу 404 внутри магазина.
        { path: '/:pathMatch(.*)*', component: NotFoundView, meta: { title: 'Страница не найдена' } },
    ],
    scrollBehavior: (_, __, saved) => saved ?? { top: 0 },
})

router.beforeEach(async to => {
    // После перезагрузки роль ещё неизвестна. Дожидаемся ответа сервера до проверки доступа.
    if (['/account', '/orders', '/login', '/admin/login', '/admin/products', '/admin/orders'].includes(to.path)) {
        await restoreSession()
    }

    if (to.path === '/account' && !sessionRole.value) return '/login'
    if (to.path === '/orders' && !sessionRole.value) return { path: '/login', query: { redirect: '/orders' } }
    if (to.path === '/login' && sessionRole.value) {
        const redirect = to.query.redirect
        return redirect === '/checkout' || redirect === '/orders' ? redirect : '/account'
    }
    if (to.path === '/admin/login' && sessionRole.value === 'admin') return '/admin/products'
    if (to.path.startsWith('/admin/') && to.path !== '/admin/login' && sessionRole.value !== 'admin') {
        return '/admin/login'
    }
})

router.afterEach(to => {
    // Название вкладки берём из настроек открытой страницы.
    document.title = to.meta.title + ' · Листва'
})

export default router
