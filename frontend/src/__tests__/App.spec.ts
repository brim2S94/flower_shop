import { describe, it, expect, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import App from '../App.vue'
import router from '../router'

describe('Листва', () => {
    it('показывает страницы в общем layout и обновляет корзину', async () => {
        vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
        await router.push('/')
        const wrapper = mount(App, { global: { plugins: [createPinia(), router] } })
        expect(wrapper.findAll('article')).toHaveLength(4)
        expect(wrapper.find('.home-footer').exists()).toBe(true)
        await wrapper.get('[aria-label="Увеличить"]').trigger('click')
        await wrapper.get('.like').trigger('click')
        await router.push('/favorites')
        expect(wrapper.findAll('article')).toHaveLength(1)
        await router.push('/cart')
        expect(wrapper.get('aside h3').text()).toContain((12760).toLocaleString('ru-RU'))
        for (const path of [
            '/',
            '/catalog',
            '/catalog/powder',
            '/cart',
            '/checkout',
            '/contacts',
            '/guestbook',
            '/admin/login',
            '/admin/products',
            '/admin/orders',
        ]) {
            await router.push(path)
            expect(wrapper.get('main').text()).toBeTruthy()
            expect(wrapper.get('header').text()).toContain('Листва')
            expect(wrapper.get('footer').text()).toContain('Администратор')
        }
        wrapper.unmount()
        vi.restoreAllMocks()
    })

    it('показывает 404 по неизвестному адресу и для отсутствующего товара', async () => {
        vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
        const wrapper = mount(App, { global: { plugins: [createPinia(), router] } })
        for (const path of ['/missing/page', '/catalog/missing']) {
            await router.push(path)
            expect(wrapper.get('main').text()).toContain('404')
            expect(wrapper.get('h1').text()).toBe('Страница не найдена')
        }
        wrapper.unmount()
        vi.restoreAllMocks()
    })

    it.each(['Самовывоз', 'Доставка'])('оформляет демо-заказ и очищает корзину — %s', async method => {
        vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
        await router.push('/checkout')
        const wrapper = mount(App, { global: { plugins: [createPinia(), router] } })
        await wrapper.get('select').setValue(method)
        await wrapper.get('form').trigger('submit')
        await flushPromises()
        expect(router.currentRoute.value.path).toBe('/order-success')
        expect(wrapper.get('h1').text()).toBe('Вы сделали заказ!')
        expect(wrapper.get('main').text()).toContain(method)
        expect(wrapper.get('main').text()).toContain((8170).toLocaleString('ru-RU'))
        await router.push('/cart')
        expect(wrapper.get('main').text()).toContain('Корзина пуста')
        wrapper.unmount()
        vi.restoreAllMocks()
    })
})
