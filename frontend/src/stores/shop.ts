import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { ApiService, logoutSession, restoreSession, sessionUserId } from '@/api/api.service'
import type { OrderDetails, Product } from '@/types/data.types'

type CartQuantities = Record<string, number>
type CartItem = Product & { quantity: number }
type CartData = { items: { productId: string; quantity: number }[] }
type CreatedOrder = { orderId: string; totalPrice: number | string }

function readCart(): CartQuantities {
    try {
        const saved: unknown = JSON.parse(localStorage.getItem('flower-cart') ?? '{}')
        if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {}
        return Object.fromEntries(
            Object.entries(saved).filter(
                ([id, quantity]) => /^[1-9]\d*$/.test(id) && Number.isSafeInteger(quantity) && quantity > 0
            )
        )
    } catch {
        return {}
    }
}

function saveGuestCart(value: CartQuantities) {
    try {
        if (Object.keys(value).length === 0) localStorage.removeItem('flower-cart')
        else localStorage.setItem('flower-cart', JSON.stringify(value))
    } catch {
        // Если хранилище недоступно, гостевая корзина работает в памяти.
    }
}

export const useShopStore = defineStore('shop', () => {
    const favorites = ref<string[]>([])
    // У гостя и каждого аккаунта в этом браузере свой список ID.
    const favoritesKey = computed(() => `flower-favorites:${sessionUserId.value ?? 'guest'}`)

    watch(favoritesKey, key => {
        try {
            const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
            favorites.value = Array.isArray(saved)
                ? [...new Set(saved.filter(id => typeof id === 'string' && /^[1-9]\d*$/.test(id)))]
                : []
        } catch {
            favorites.value = []
        }
    }, { immediate: true, flush: 'sync' })

    function saveFavorites(ids: string[]) {
        favorites.value = ids
        try {
            if (ids.length) localStorage.setItem(favoritesKey.value, JSON.stringify(ids))
            else localStorage.removeItem(favoritesKey.value)
        } catch {
            // Если браузер запретил запись, избранное остаётся доступным до перезагрузки.
        }
    }

    function reconcileFavorites(catalog: Product[]) {
        const available = new Set(catalog.map(product => product.product_id))
        const ids = favorites.value.filter(id => available.has(id))
        if (ids.length !== favorites.value.length) saveFavorites(ids)
    }

    const quantities = ref<CartQuantities>(readCart())
    const products = ref<Product[]>([])
    const productDetails = ref<Record<string, Product>>({})
    const removedUnavailable = ref(false)
    const lastOrder = ref<{ number: string; total: number }>()
    const orderCount = ref<number | null>(null)
    let pendingOrders: Promise<OrderDetails[]> | null = null

    // Шапка и страница «Мои заказы» используют один запрос при открытии сайта.
    function loadMyOrders() {
        if (pendingOrders) return pendingOrders
        const request = ApiService.get<OrderDetails[]>('/orders')
            .then(({ data }) => {
                if (pendingOrders === request) orderCount.value = data.length
                return data
            })
            .finally(() => {
                if (pendingOrders === request) pendingOrders = null
            })
        pendingOrders = request
        return request
    }

    function refreshOrderCount() {
        pendingOrders = null
        orderCount.value = null
        if (sessionUserId.value) void loadMyOrders().catch(() => {
            // Если список недоступен, скрываем счётчик до следующей загрузки.
        })
    }
    let catalogLoaded = false
    let loadingCatalog: Promise<Product[]> | null = null

    const restoring = ref(true)
    const loadingCart = ref(false)
    const cartError = ref<'load' | 'save' | null>(null)
    const submitting = ref(false)
    const cartBusy = computed(() => restoring.value || loadingCart.value || submitting.value)
    // После ошибки загрузки ещё неизвестно содержимое серверной корзины. PUT с локальными данными затёр бы её.
    const cartLocked = computed(() => cartBusy.value || cartError.value === 'load')
    let sessionVersion = 0
    let pendingLoad: Promise<void> | null = null
    let pendingSave: Promise<void> | null = null
    let dirty = false

    function cartData(): CartData {
        return { items: Object.entries(quantities.value).map(([productId, quantity]) => ({ productId, quantity })) }
    }

    // Пока идёт запрос, новые нажатия объединяются в следующую запись.
    async function flushCart(version: number) {
        try {
            while (dirty && version === sessionVersion) {
                // Сбрасываем флаг до await, чтобы заметить изменения, сделанные во время запроса.
                dirty = false
                await ApiService.put<void, CartData>('/orders/cart', cartData())
                if (version !== sessionVersion) return
                cartError.value = null
                saveGuestCart({})
            }
        } catch {
            if (version === sessionVersion) {
                dirty = true
                cartError.value = 'save'
            }
        } finally {
            if (version === sessionVersion) pendingSave = null
        }
    }

    function saveCart() {
        if (!sessionUserId.value) {
            saveGuestCart(quantities.value)
            return
        }
        dirty = true
        // Пока есть pendingSave, уже запущенный цикл сам отправит обновлённую корзину.
        pendingSave ??= flushCart(sessionVersion)
    }

    async function loadCart() {
        // Если за время запроса аккаунт сменился, ответ относится к предыдущей корзине.
        const version = sessionVersion
        loadingCart.value = true
        cartError.value = null
        try {
            const [response] = await Promise.all([ApiService.get<CartData>('/orders/cart'), loadProducts()])
            if (version !== sessionVersion) return
            const merged: CartQuantities = {}
            for (const { productId, quantity } of response.data.items) merged[productId] = quantity
            // При входе добавляем гостевые количества к уже сохранённым на сервере.
            const guestItems = Object.entries(quantities.value)
            for (const [id, quantity] of guestItems) merged[id] = (merged[id] ?? 0) + quantity
            quantities.value = merged
            if (guestItems.length) saveCart()
            else if (removedUnavailable.value) saveGuestCart({})
        } catch {
            if (version === sessionVersion) cartError.value = 'load'
        } finally {
            if (version === sessionVersion) {
                loadingCart.value = false
                pendingLoad = null
            }
        }
    }

    function retryCart() {
        if (cartError.value === 'load') pendingLoad = loadCart()
        else if (cartError.value === 'save') saveCart()
    }

    watch(sessionUserId, (userId, previousId) => {
        // Новая версия позволяет игнорировать поздние ответы старой сессии.
        sessionVersion++
        refreshOrderCount()
        pendingLoad = null
        pendingSave = null
        dirty = false
        loadingCart.value = false
        cartError.value = null
        // При первом входе сохраняем гостевые позиции для объединения. При выходе очищаем данные прошлого аккаунта.
        if (previousId) {
            clearCart()
            lastOrder.value = undefined
        }
        if (userId) pendingLoad = loadCart()
    }, { immediate: true, flush: 'sync' })

    void restoreSession().then(() => { restoring.value = false })

    function rememberProduct(product: Product) {
        productDetails.value[product.product_id] = product
    }

    function updateProduct(product: Product) {
        rememberProduct(product)
        const index = products.value.findIndex(item => item.product_id === product.product_id)
        if (index !== -1) products.value[index] = product
        else if (catalogLoaded) products.value.push(product)
    }

    function removeProduct(id: string) {
        products.value = products.value.filter(item => item.product_id !== id)
        delete productDetails.value[id]
        if (favorites.value.includes(id)) toggleFavorite(id)
        if (quantities.value[id]) {
            delete quantities.value[id]
            removedUnavailable.value = true
            if (!sessionUserId.value) saveGuestCart(quantities.value)
        }
    }

    async function loadProducts(): Promise<Product[]> {
        // Главная и корзина могут запросить каталог одновременно. Делим между ними одну загрузку.
        if (catalogLoaded) return products.value
        if (!loadingCatalog) {
            loadingCatalog = ApiService.get<Product[]>('/products')
                .then(response => {
                    products.value = response.data
                    reconcileFavorites(products.value)
                    productDetails.value = {}
                    for (const product of products.value) rememberProduct(product)
                    for (const id of Object.keys(quantities.value)) {
                        if (!productDetails.value[id]) {
                            delete quantities.value[id]
                            removedUnavailable.value = true
                        }
                    }
                    if (!sessionUserId.value && removedUnavailable.value) saveGuestCart(quantities.value)
                    catalogLoaded = true
                    return products.value
                })
                .finally(() => {
                    loadingCatalog = null
                })
        }
        return loadingCatalog
    }

    // По ID связываем количество с карточкой товара. Пустой массив в flatMap пропускает ещё не загруженные товары.
    const cart = computed<CartItem[]>(() =>
        Object.entries(quantities.value).flatMap(([id, quantity]) => {
            const product = productDetails.value[id]
            return product && quantity > 0 ? [{ ...product, quantity }] : []
        })
    )
    const count = computed(() => Object.values(quantities.value).reduce((sum, quantity) => sum + quantity, 0))
    const total = computed(() => cart.value.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0))

    function changeQuantity(id: string, delta: number) {
        if (cartLocked.value) return
        const quantity = (quantities.value[id] ?? 0) + delta
        if (quantity > 0 && Number.isSafeInteger(quantity)) quantities.value[id] = quantity
        else delete quantities.value[id]
        saveCart()
    }

    function addToCart(product: Product) {
        rememberProduct(product)
        changeQuantity(product.product_id, 1)
    }

    function removeFromCart(id: string) {
        if (cartLocked.value) return
        delete quantities.value[id]
        saveCart()
    }

    function clearCart() {
        quantities.value = {}
        removedUnavailable.value = false
    }

    async function logout() {
        if (submitting.value) throw new Error('Дождитесь завершения операции')
        submitting.value = true
        try {
            await pendingLoad
            await pendingSave
            if (dirty) throw new Error('Не удалось сохранить корзину')
            await logoutSession()
        } finally {
            submitting.value = false
        }
    }

    async function placeOrder() {
        if (!sessionUserId.value || cartLocked.value || !count.value) throw new Error('Корзина недоступна')
        submitting.value = true
        const version = sessionVersion
        try {
            // Последний PUT корзины должен завершиться до POST, иначе он может заново создать корзину.
            await pendingSave
            if (version !== sessionVersion || dirty) throw new Error('Не удалось сохранить корзину')
            const response = await ApiService.post<CreatedOrder, CartData>('/orders', cartData())
            if (version !== sessionVersion) throw new Error('Аккаунт изменился')
            lastOrder.value = { number: String(response.data.orderId), total: Number(response.data.totalPrice) }
            if (orderCount.value === null || pendingOrders) refreshOrderCount()
            else orderCount.value++
            clearCart()
        } finally {
            submitting.value = false
        }
    }

    function toggleFavorite(id: string) {
        if (favorites.value.includes(id)) saveFavorites(favorites.value.filter(item => item !== id))
        else saveFavorites([...favorites.value, id])
    }

    return {
        orderCount, loadMyOrders, refreshOrderCount,
        favorites, quantities, cart, count, total, lastOrder, removedUnavailable, loadProducts,
        cartBusy, cartLocked, cartError, retryCart, updateProduct, removeProduct, reconcileFavorites,
        addToCart, changeQuantity, removeFromCart, placeOrder, toggleFavorite, logout,
    }
})
