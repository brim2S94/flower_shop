import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia, disposePinia } from 'pinia'
import { sessionRole, sessionUserId } from '@/api/api.service'
import App from '../App.vue'
import router from '../router'

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn() }))

// Страницы работают с тестовым каталогом, не зависящим от содержимого локальной БД.
vi.mock('@/api/api.service', async importOriginal => ({
    ...(await importOriginal<typeof import('@/api/api.service')>()),
    ApiService: api,
    restoreSession: async () => {},
}))

const products = ['Пудра', 'Апрель', 'Луг', 'Облако'].map((product_name, index) => ({
    product_id: String(index + 1),
    product_name,
    product_image: '/images/products/powder.png',
    product_description: 'Букет',
    category_id: '1',
    price: 6380,
}))

enableAutoUnmount(afterEach)
let pinia: ReturnType<typeof createPinia>

beforeEach(() => {
    pinia = createPinia()
    localStorage.clear()
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    api.get.mockImplementation(async (path: string) => {
        if (path === '/products' || path === '/admin/products') return { data: products }
        if (path === '/products/1') return { data: products[0] }
        if (path === '/products/999') throw { isAxiosError: true, response: { status: 404 } }
        if (path === '/orders/cart') return { data: { items: [{ productId: '1', quantity: 1 }] } }
        if (['/products/categories', '/admin/categories', '/admin/orders'].includes(path)) return { data: [] }
        throw new Error(`Неожиданный запрос ${path}`)
    })
})

afterEach(() => {
    disposePinia(pinia)
    sessionRole.value = null
    sessionUserId.value = null
    vi.restoreAllMocks()
    vi.resetAllMocks()
})

async function openPage(path: string) {
    await router.push(path)
    const wrapper = mount(App, { global: { plugins: [pinia, router] } })
    await flushPromises()
    return wrapper
}

describe('Листва', () => {
    it('показывает страницы в общем layout и обновляет корзину', async () => {
        const wrapper = await openPage('/')
        expect(wrapper.findAll('article')).toHaveLength(4)
        expect(wrapper.find('.home-footer').exists()).toBe(true)
        await wrapper.get('article .add').trigger('click')
        await wrapper.get('[aria-label="Увеличить"]').trigger('click')
        await wrapper.get('.like').trigger('click')
        await router.push('/favorites')
        await flushPromises()
        expect(wrapper.findAll('article')).toHaveLength(1)
        await router.push('/cart')
        await flushPromises()
        expect(wrapper.get('aside h3').text()).toContain((12760).toLocaleString('ru-RU'))
        for (const path of ['/', '/catalog', '/catalog/1', '/cart', '/checkout', '/contacts', '/admin/login', '/admin/products', '/admin/orders']) {
            if (path === '/admin/products') sessionRole.value = 'admin'
            await router.push(path)
            await flushPromises()
            expect(router.currentRoute.value.path).toBe(path)
            expect(wrapper.get('main').text()).toBeTruthy()
            expect(wrapper.get('header').text()).toContain('Листва')
            expect(wrapper.get('footer').text()).toContain('Администратор')
        }
    })

    it('открывает помощь без входа и показывает ссылки на основные действия', async () => {
        const wrapper = await openPage('/')
        await wrapper.get('header a[href="/help"]').trigger('click')
        await flushPromises()
        expect(wrapper.get('h1').text()).toBe('Помощь')
        expect(wrapper.get('main').text()).toContain('Подтвердить заказ')
        for (const path of ['/account', '/catalog', '/cart', '/orders', '/contacts']) {
            expect(wrapper.find(`main a[href="${path}"]`).exists()).toBe(true)
        }
        expect(wrapper.find('footer a[href="/help"]').exists()).toBe(true)
    })

    it.each(['Вход', 'Регистрация', 'Администратор'])('проверяет почту перед отправкой — %s', async mode => {
        const wrapper = await openPage(mode === 'Администратор' ? '/admin/login' : '/login')
        if (mode === 'Регистрация') {
            await wrapper.get('.switch').trigger('click')
            await wrapper.get('input[autocomplete="username"]').setValue('Анна')
        }
        await wrapper.get('input[type="password"]').setValue('test-password')
        const email = wrapper.get('input[type="email"]')
        for (const address of ['нет-почты', 'a@local', 'a..b@test.ru', 'user@-site.ru']) {
            await email.setValue(address)
            await wrapper.get('form').trigger('submit')
            expect(wrapper.get('#email-error').text()).toContain('name@example.ru')
            expect(api.post).not.toHaveBeenCalled()
        }

        api.post.mockResolvedValue({ data: { message: 'Готово', role: 'admin' } })
        await email.setValue('anna+shop@example.ru')
        await wrapper.get('form').trigger('submit')
        await flushPromises()
        expect(wrapper.find('#email-error').exists()).toBe(false)
        expect(api.post).toHaveBeenCalledWith(
            mode === 'Регистрация' ? '/auth/register' : '/auth/login',
            expect.objectContaining({ email: 'anna+shop@example.ru' })
        )
    })

    it('показывает 404 по неизвестному адресу и для отсутствующего товара', async () => {
        const wrapper = await openPage('/')
        for (const path of ['/missing/page', '/catalog/999']) {
            await router.push(path)
            await flushPromises()
            expect(wrapper.get('main').text()).toContain('404')
            expect(wrapper.get('h1').text()).toBe('Страница не найдена')
        }
    })

    it('предлагает гостю войти перед оформлением заказа', async () => {
        localStorage.setItem('flower-cart', '{"1":1}')
        const wrapper = await openPage('/checkout')
        expect(wrapper.get('main .btn').attributes('href')).toBe('/login?redirect=/checkout')
        expect(api.post).not.toHaveBeenCalled()
    })

    it('оформляет заказ из серверной корзины и очищает её', async () => {
        sessionUserId.value = 'user-1'
        sessionRole.value = 'user'
        api.post.mockResolvedValue({ data: { orderId: '42', totalPrice: 6380 } })
        const wrapper = await openPage('/checkout')
        await wrapper.get('aside button').trigger('click')
        await flushPromises()
        expect(api.post).toHaveBeenCalledWith('/orders', { items: [{ productId: '1', quantity: 1 }] })
        expect(router.currentRoute.value.path).toBe('/order-success')
        expect(wrapper.get('h1').text()).toBe('Вы сделали заказ!')
        expect(wrapper.get('main').text()).toContain('№ 42')
        expect(wrapper.get('main').text()).toContain((6380).toLocaleString('ru-RU'))
        await router.push('/cart')
        await flushPromises()
        expect(wrapper.get('main').text()).toContain('Корзина пуста')
    })
})
