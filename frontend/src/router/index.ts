import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import CatalogView from '@/views/CatalogView.vue'
import ProductView from '@/views/ProductView.vue'
import FavoritesView from '@/views/FavoritesView.vue'
import CartView from '@/views/CartView.vue'
import CheckoutView from '@/views/CheckoutView.vue'
import OrderSuccessView from '@/views/OrderSuccessView.vue'
import NotFoundView from '@/views/NotFoundView.vue'
import ContactsView from '@/views/ContactsView.vue'
import GuestbookView from '@/views/GuestbookView.vue'
import LoginView from '@/views/LoginView.vue'
import AdminProductsView from '@/views/AdminProductsView.vue'
import AdminOrdersView from '@/views/AdminOrdersView.vue'

const router = createRouter({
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
        { path: '/guestbook', component: GuestbookView, meta: { title: 'Гостевая книга' } },
        { path: '/admin/login', component: LoginView, meta: { title: 'Вход администратора' } },
        { path: '/admin/products', component: AdminProductsView, meta: { title: 'Управление букетами' } },
        { path: '/admin/orders', component: AdminOrdersView, meta: { title: 'Управление заказами' } },
        { path: '/admin', redirect: '/admin/login' },
        { path: '/:pathMatch(.*)*', component: NotFoundView, meta: { title: 'Страница не найдена' } },
    ],
    scrollBehavior: (_, __, saved) => saved ?? { top: 0 },
})

router.afterEach(to => {
    document.title = to.meta.title + ' · Листва'
})

export default router
