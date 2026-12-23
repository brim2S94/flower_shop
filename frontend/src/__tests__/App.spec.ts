import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia, disposePinia } from 'pinia'
import { sessionRole, sessionUserId } from '@/api/api.service'
import { useShopStore } from '@/stores/shop'
import App from '../App.vue'
import router from '../router'

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }))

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
        if (['/products/categories', '/admin/categories', '/admin/orders', '/orders'].includes(path)) return { data: [] }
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
    const wrapper = mount(App, { global: { plugins: [pinia, router], stubs: { VFileInput: true } } })
    await flushPromises()
    return wrapper
}

describe('Листва', () => {
    it('показывает переход из профиля в админ-панель только администратору', async () => {
        sessionRole.value = 'user'
        sessionUserId.value = 'user-1'
        const wrapper = await openPage('/account')
        expect(wrapper.find('main a[href="/admin/products"]').exists()).toBe(false)

        sessionRole.value = 'admin'
        sessionUserId.value = 'admin-1'
        await flushPromises()
        const link = wrapper.get('main a[href="/orders"] + a[href="/admin/products"]')
        expect(link.text()).toBe('В админ-панель')
        await link.trigger('click')
        await flushPromises()
        expect(router.currentRoute.value.path).toBe('/admin/products')
    })

    it.each(['/orders', '/admin/orders'])('удаляет только подтверждённый заказ через %s', async path => {
        sessionRole.value = path === '/orders' ? 'user' : 'admin'
        sessionUserId.value = 'user-1'
        const get = api.get.getMockImplementation()!
        api.get.mockImplementation(async url => url === path
            ? { data: ['12', '13'].map(id => ({ id, total_price: 100, items: [] })) }
            : get(url))
        const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true)
        const wrapper = await openPage(path)
        const customer = path === '/orders'
        const action = customer ? 'Отменить заказ' : 'Удалить заказ'
        const badge = 'header a[href="/orders"] small'
        if (customer) {
            expect(wrapper.get(badge).text()).toBe('2')
            expect(wrapper.get('h1').text()).toContain('Мои заказы (2)')
        } else expect(wrapper.find(badge).exists()).toBe(false)
        const button = wrapper.get(`[aria-label="${action} № 12"]`)
        expect(button.text()).toBe(action)
        await button.trigger('click')
        expect(confirm).toHaveBeenCalledWith(expect.stringContaining(action + ' № 12'))
        expect(api.delete).not.toHaveBeenCalled()
        api.delete.mockRejectedValueOnce(new Error('Ошибка сети'))
        await button.trigger('click')
        await flushPromises()
        expect(wrapper.get('.orders [role="alert"]').text()).toContain('Не удалось ' + action.toLowerCase() + ' № 12')
        if (customer) expect(wrapper.get(badge).text()).toBe('2')
        api.delete.mockResolvedValueOnce({ status: 204 })
        await button.trigger('click')
        await flushPromises()
        expect(api.delete).toHaveBeenLastCalledWith(`${path}/12`)
        expect(wrapper.findAll('.orders section')).toHaveLength(1)
        expect(wrapper.get('.orders h2').text()).toContain('13')
        if (customer) {
            expect(wrapper.get(badge).text()).toBe('1')
            expect(wrapper.get('h1').text()).toContain('Мои заказы (1)')
            sessionUserId.value = null
            await flushPromises()
            expect(wrapper.find(badge).exists()).toBe(false)
        }
    })

    it('восстанавливает избранное после перезагрузки и разделяет списки аккаунтов', async () => {
        const shop = useShopStore(pinia)
        shop.toggleFavorite('1')
        sessionUserId.value = 'user-1'
        expect(shop.favorites).toEqual([])
        shop.toggleFavorite('2')
        sessionUserId.value = 'user-2'
        expect(shop.favorites).toEqual([])
        await flushPromises()
        disposePinia(pinia)
        pinia = createPinia()
        sessionUserId.value = null
        const wrapper = await openPage('/favorites')
        expect(wrapper.get('article').text()).toContain('Пудра')
        sessionUserId.value = 'user-1'
        await flushPromises()
        expect(wrapper.get('article').text()).toContain('Апрель')
        await wrapper.get('.like').trigger('click')
        sessionUserId.value = null
        sessionUserId.value = 'user-1'
        expect(useShopStore(pinia).favorites).toEqual([])
        await flushPromises()
    })

    it('удаляет товар только после подтверждения и успешного ответа сервера', async () => {
        sessionRole.value = 'admin'
        const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true)
        const wrapper = await openPage('/admin/products')
        const shop = useShopStore(pinia)
        await shop.loadProducts()
        shop.toggleFavorite('1')
        await wrapper.get('.split > div > .btn').trigger('click')
        expect(wrapper.find('.editor .delete').exists()).toBe(false)
        await wrapper.get('.line button').trigger('click')
        const button = wrapper.get('.editor .delete')
        await button.trigger('click')
        expect(confirm).toHaveBeenCalledWith(expect.stringContaining('Пудра'))
        expect(api.delete).not.toHaveBeenCalled()
        api.delete.mockRejectedValueOnce({
            isAxiosError: true, response: { status: 409, data: { message: 'Товар используется в заказах' } },
        })
        await button.trigger('click')
        await flushPromises()
        expect(wrapper.get('.editor [role="alert"]').text()).toContain('Товар используется в заказах')
        expect(shop.favorites).toEqual(['1'])
        api.delete.mockResolvedValueOnce({ status: 204 })
        await button.trigger('click')
        await flushPromises()
        expect(api.delete).toHaveBeenCalledWith('/admin/products/1')
        expect(wrapper.find('.editor').exists()).toBe(false)
        expect(wrapper.findAll('.line')).toHaveLength(3)
        expect(shop.favorites).toEqual([])
        expect(await shop.loadProducts()).toHaveLength(3)
    })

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
        expect(wrapper.get('header a[href="/orders"] small').text()).toBe('1')
        expect(wrapper.get('main').text()).toContain('№ 42')
        expect(wrapper.get('main').text()).toContain((6380).toLocaleString('ru-RU'))
        await router.push('/cart')
        await flushPromises()
        expect(wrapper.get('main').text()).toContain('Корзина пуста')
    })
})
