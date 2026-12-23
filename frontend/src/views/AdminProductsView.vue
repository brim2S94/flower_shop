<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { isAxiosError, toFormData } from 'axios'
import { VFileInput } from 'vuetify/components/VFileInput'
import AdminNav from '@/components/AdminNav.vue'
import { formatPrice } from '@/price'
import { ApiService, productImageUrl } from '@/api/api.service'
import { useShopStore } from '@/stores/shop'
import type { AdminOrder, Category, Product, ProductUpdate } from '@/types/data.types'

type ProductDraft = Omit<Product, 'product_id' | 'product_image' | 'price'> & {
    product_id?: string
    product_image?: string
    price: number | ''
}

const shop = useShopStore()
const products = ref<Product[]>([])
const categories = ref<Category[]>([])
const orders = ref<AdminOrder[] | null>(null)
const ordersError = ref(false)

const averageOrder = computed(() => {
    if (!orders.value?.length) return '—'
    // Складываем суммы в копейках, чтобы не накапливать погрешность при сложении дробных цен.
    const totalKopecks = orders.value.reduce((sum, order) => sum + Math.round(Number(order.total_price) * 100), 0)
    return formatPrice(Math.round(totalKopecks / orders.value.length) / 100)
})

const popularProducts = computed(() => {
    // Считаем штуки по ID, чтобы два букета в одной позиции учитывались дважды.
    const quantities = new Map<string, number>()
    for (const order of orders.value ?? []) {
        for (const item of order.items) {
            quantities.set(item.product_id, (quantities.get(item.product_id) ?? 0) + item.quantity)
        }
    }
    const top = products.value
        .map(product => ({
            id: product.product_id,
            name: product.product_name,
            quantity: quantities.get(product.product_id) ?? 0,
        }))
        .filter(item => item.quantity > 0)
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 3)

    // Полная ширина полосы соответствует количеству самого популярного букета.
    const maxQuantity = top[0]?.quantity ?? 1
    return top.map(item => ({ ...item, width: (item.quantity / maxQuantity) * 100 + '%' }))
})

const loading = ref(true)
const loadError = ref(false)
const draft = ref<ProductDraft | null>(null)
const nameInput = ref<HTMLInputElement | null>(null)
const imageFile = ref<File | null>(null)
const imagePreview = ref('')
const previewSrc = computed(() => {
    const path = draft.value?.product_image
    return imagePreview.value || (path ? productImageUrl(path) : '')
})
const imageError = ref('')
const imageTypes = ['image/jpeg', 'image/png', 'image/webp']
const pendingAction = ref<'save' | 'delete' | null>(null)
const saving = computed(() => pendingAction.value !== null)
const productError = ref('')
const savedId = ref('')
const savedMessage = ref('')
const categoryName = ref('')
const addingCategory = ref(false)
const categoryError = ref('')
const categoryMessage = ref('')

async function loadCatalog() {
    loading.value = true
    loadError.value = false
    try {
        const [productResponse, categoryResponse] = await Promise.all([
            ApiService.get<Product[]>('/admin/products'),
            ApiService.get<Category[]>('/admin/categories'),
        ])
        products.value = productResponse.data
        categories.value = categoryResponse.data
    } catch {
        loadError.value = true
    } finally {
        loading.value = false
    }
}

async function loadOrders() {
    ordersError.value = false
    try {
        const response = await ApiService.get<AdminOrder[]>('/admin/orders')
        orders.value = response.data
    } catch {
        ordersError.value = true
    }
}

onMounted(loadCatalog)
onMounted(loadOrders)

watch(draft, () => {
    imageFile.value = null
})

watch(imageFile, (file, _, onCleanup) => {
    imagePreview.value = ''
    imageError.value = ''
    productError.value = ''
    if (!file) return

    if (!imageTypes.includes(file.type)) {
        imageError.value = 'Выберите изображение в формате JPG, PNG или WebP.'
        return
    }
    if (file.size > 5 * 1024 * 1024) {
        imageError.value = 'Размер изображения не должен превышать 5 МБ.'
        return
    }

    // Для предпросмотра достаточно локального URL. Освобождаем его при смене файла или закрытии формы.
    const url = URL.createObjectURL(file)
    imagePreview.value = url
    onCleanup(() => URL.revokeObjectURL(url))
})

function handlePreviewError() {
    if (!imagePreview.value) return
    imagePreview.value = ''
    imageError.value = 'Не удалось открыть изображение. Выберите другой файл.'
}

async function toggleEditor(product?: Product) {
    if (product && draft.value?.product_id === product.product_id) {
        draft.value = null
        return
    }

    // Редактируем копию, чтобы отмена не меняла товар в списке. У нового товара ещё нет ID.
    draft.value = product
        ? { ...product, price: Number(product.price) }
        : { product_name: '', product_description: '', category_id: '', price: '' }
    productError.value = ''
    savedId.value = ''
    // Поле появится в DOM после обновления шаблона. До этого переводить на него фокус рано.
    await nextTick()
    nameInput.value?.focus()
}

function errorText(error: unknown, fallback: string) {
    if (isAxiosError<{ message: string }>(error) && error.response?.data?.message) {
        return error.response.data.message
    }
    return fallback
}

async function saveProduct() {
    if (!draft.value || saving.value || addingCategory.value || imageError.value) return
    const { product_id, product_name, product_description, category_id, price } = draft.value
    if (!product_name.trim() || !product_description.trim()) {
        productError.value = 'Заполните название и описание.'
        return
    }
    if (!product_id && !imageFile.value) {
        productError.value = 'Выберите фото товара.'
        return
    }
    pendingAction.value = 'save'
    productError.value = ''
    try {
        const fields: ProductUpdate = {
            product_name: product_name.trim(),
            product_description: product_description.trim(),
            category_id: Number(category_id),
            price: Number(price),
        }
        // Без нового фото отправляем только поля товара в JSON и сохраняем прежний путь на сервере.
        const data = imageFile.value ? toFormData({ ...fields, image: imageFile.value }) : fields
        const { data: saved } = product_id
            ? await ApiService.put<Product, typeof data>(`/admin/products/${product_id}`, data)
            : await ApiService.post<Product, typeof data>('/admin/products', data)
        if (product_id) {
            products.value = products.value.map(item => (item.product_id === product_id ? saved : item))
        } else {
            products.value.unshift(saved)
        }
        shop.updateProduct(saved)
        savedId.value = saved.product_id
        savedMessage.value = product_id ? 'Изменения сохранены' : 'Товар добавлен'
        draft.value = null
    } catch (error) {
        productError.value = errorText(error, 'Не удалось сохранить изменения.')
    } finally {
        pendingAction.value = null
    }
}

async function deleteProduct() {
    const id = draft.value?.product_id
    if (!id || saving.value || addingCategory.value) return
    // Название в черновике могло измениться без сохранения.
    const product = products.value.find(item => item.product_id === id)
    if (!product || !window.confirm(`Удалить товар «${product.product_name}»? Это действие нельзя отменить.`)) return

    pendingAction.value = 'delete'
    productError.value = ''
    try {
        await ApiService.delete<void>(`/admin/products/${id}`)
        products.value = products.value.filter(item => item.product_id !== id)
        shop.removeProduct(id)
        draft.value = null
    } catch (error) {
        productError.value = errorText(error, 'Не удалось удалить товар.')
    } finally {
        pendingAction.value = null
    }
}

async function addCategory() {
    const name = categoryName.value.trim()
    if (!name || addingCategory.value || saving.value) return
    addingCategory.value = true
    categoryError.value = ''
    categoryMessage.value = ''
    try {
        const response = await ApiService.post<Category, Pick<Category, 'category_name'>>('/admin/categories', {
            category_name: name,
        })
        categories.value.push(response.data)
        if (draft.value) draft.value.category_id = response.data.id
        categoryName.value = ''
        categoryMessage.value = `Категория «${response.data.category_name}» добавлена.`
    } catch (error) {
        categoryError.value = errorText(error, 'Не удалось добавить категорию.')
    } finally {
        addingCategory.value = false
    }
}
</script>
<template>
    <AdminNav />
    <p v-if="loading">Загрузка товаров…</p>
    <div v-else-if="loadError" class="row panel" role="alert">
        <span>Не удалось загрузить товары и категории.</span>
        <button class="link" @click="loadCatalog">Повторить</button>
    </div>
    <section v-if="!loading && !loadError" class="panel statistics" aria-label="Статистика магазина">
        <div>
            <h2>Сводка</h2>
            <dl>
                <div>
                    <dt>Категорий</dt>
                    <dd>{{ categories.length }}</dd>
                </div>
                <div>
                    <dt>Товаров</dt>
                    <dd>{{ products.length }}</dd>
                </div>
                <div>
                    <dt>Заказов</dt>
                    <dd>{{ orders?.length ?? '—' }}</dd>
                </div>
                <div>
                    <dt>Средний чек</dt>
                    <dd>{{ averageOrder }}</dd>
                </div>
            </dl>
        </div>
        <div>
            <h2>Популярные букеты</h2>
            <div v-if="ordersError" class="row" role="alert">
                <span>Не удалось загрузить заказы.</span>
                <button class="link" @click="loadOrders">Повторить</button>
            </div>
            <p v-else-if="!orders" role="status">Загрузка заказов…</p>
            <p v-else-if="!popularProducts.length">Пока нет заказанных букетов.</p>
            <div v-for="item in popularProducts" v-else :key="item.id" class="ranking">
                <span>{{ item.name }}</span>
                <div class="track" aria-hidden="true">
                    <div :style="{ width: item.width }"></div>
                </div>
                <span>{{ item.quantity }} шт.</span>
            </div>
        </div>
    </section>
    <div v-if="!loading && !loadError" class="split">
        <div>
            <button v-if="!draft" class="btn" :disabled="addingCategory" @click="toggleEditor()">
                Добавить товар
            </button>
            <section v-else>
                <form class="panel editor" @submit.prevent="saveProduct">
                    <h2>{{ draft.product_id ? 'Редактирование товара' : 'Новый товар' }}</h2>
                    <label>
                        Название
                        <input ref="nameInput" v-model="draft.product_name" required maxlength="255" :disabled="saving" />
                    </label>
                    <label>
                        Описание
                        <textarea
                            v-model="draft.product_description"
                            rows="3"
                            required
                            maxlength="255"
                            :disabled="saving"
                        ></textarea>
                    </label>
                    <div class="fields">
                        <label>
                            Категория
                            <select v-model="draft.category_id" required :disabled="saving || addingCategory">
                                <option disabled value="">
                                    {{ categories.length ? 'Выберите категорию' : 'Сначала добавьте категорию' }}
                                </option>
                                <option v-for="category in categories" :key="category.id" :value="category.id">
                                    {{ category.category_name }}
                                </option>
                            </select>
                        </label>
                        <label>
                            Цена, ₽
                            <input
                                v-model.number="draft.price"
                                type="number"
                                min="0"
                                step="0.01"
                                required
                                :disabled="saving"
                            />
                        </label>
                    </div>
                    <div class="image-editor" :class="{ 'no-preview': !previewSrc }">
                        <img
                            v-if="previewSrc"
                            class="photo"
                            :src="previewSrc"
                            :alt="imagePreview ? 'Новое фото товара' : 'Текущее фото товара'"
                            @error="handlePreviewError"
                        />
                        <div>
                            <v-file-input
                                v-model="imageFile"
                                :accept="imageTypes.join(',')"
                                :label="imageFile ? 'Фото товара' : 'Выбрать фото'"
                                :disabled="saving"
                                :clearable="false"
                                prepend-icon=""
                                variant="solo"
                                density="comfortable"
                                flat
                                show-size
                                hide-details
                            />
                            <small>JPG, PNG или WebP · до 5 МБ</small>
                            <button
                                v-if="imageFile"
                                type="button"
                                class="link"
                                :disabled="saving"
                                @click="imageFile = null"
                            >
                                Сбросить выбор
                            </button>
                        </div>
                    </div>
                    <p v-if="imageError" role="alert">{{ imageError }}</p>
                    <p v-if="productError" role="alert">{{ productError }}</p>
                    <div class="actions">
                        <button class="btn" :disabled="saving || addingCategory || !!imageError">
                            {{ pendingAction === 'save' ? 'Сохранение…' : draft.product_id ? 'Сохранить' : 'Добавить товар' }}
                        </button>
                        <button type="button" class="link" :disabled="saving || addingCategory" @click="draft = null">
                            Отмена
                        </button>
                        <button
                            v-if="draft.product_id"
                            type="button"
                            class="link delete"
                            :disabled="saving || addingCategory"
                            @click="deleteProduct"
                        >
                            {{ pendingAction === 'delete' ? 'Удаление…' : 'Удалить' }}
                        </button>
                    </div>
                </form>
            </section>
            <p v-if="!products.length && !draft">Товаров пока нет.</p>
            <div v-for="item in products" :key="item.product_id" class="line">
                <img class="thumbnail" :src="productImageUrl(item.product_image)" alt="" />
                <div>
                    {{ item.product_name }}
                    <small v-if="savedId === item.product_id" role="status">{{ savedMessage }}</small>
                </div>
                <strong>{{ formatPrice(item.price) }}</strong>
                <button
                    class="link"
                    :disabled="saving || addingCategory"
                    :aria-expanded="draft?.product_id === item.product_id"
                    @click="toggleEditor(item)"
                >
                    {{ draft?.product_id === item.product_id ? 'Закрыть' : 'Изменить' }}
                </button>
            </div>
        </div>
        <aside>
            <h2>Категории</h2>
            <ul v-if="categories.length">
                <li v-for="category in categories" :key="category.id">{{ category.category_name }}</li>
            </ul>
            <form @submit.prevent="addCategory">
                <label>
                    Новая категория
                    <input v-model="categoryName" required maxlength="255" :disabled="addingCategory" />
                </label>
                <p v-if="categoryError" role="alert">{{ categoryError }}</p>
                <p v-else-if="categoryMessage" role="status">{{ categoryMessage }}</p>
                <button class="btn" :disabled="!categoryName.trim() || addingCategory || saving">
                    {{ addingCategory ? 'Добавление…' : draft ? 'Добавить и выбрать' : 'Добавить категорию' }}
                </button>
            </form>
        </aside>
    </div>
</template>

<style scoped>
.statistics {
    display: grid;
    grid-template-columns: 1.2fr 1fr;
    gap: 24px;
    margin-bottom: 28px;
    padding: 22px 28px;
    font-variant-numeric: tabular-nums;
}
.statistics h2 {
    font-size: 25px;
    margin-bottom: 14px;
}
.statistics dl {
    display: grid;
    grid-template-columns: repeat(3, 1fr) 1.5fr;
    gap: var(--gap);
    margin: 0;
}
.statistics dt {
    color: var(--text);
    font-size: 14px;
}
.statistics dd {
    margin: 6px 0 0;
    font: 28px var(--heading-font);
    overflow-wrap: anywhere;
}
.ranking {
    display: grid;
    grid-template-columns: 40% 1fr 60px;
    gap: 12px;
    align-items: center;
    margin-top: 8px;
    font-size: 14px;
    overflow-wrap: anywhere;
}
.ranking span:last-child {
    text-align: right;
}
.track,
.track > div {
    height: 8px;
    border-radius: var(--pill);
    background: #dce9dd;
}
.track > div {
    background: var(--green);
}
.split > *,
.fields > *,
.line > div {
    min-width: 0;
    overflow-wrap: anywhere;
}
.thumbnail {
    aspect-ratio: 1;
    object-fit: cover;
}
small {
    display: block;
    color: var(--green);
    margin-top: 6px;
}
.editor {
    margin: 16px 0;
    grid-template-columns: minmax(0, 1fr);
}
.image-editor {
    display: grid;
    grid-template-columns: 96px minmax(0, 1fr);
    gap: var(--gap);
    align-items: center;
}
.image-editor.no-preview {
    grid-template-columns: minmax(0, 1fr);
}
.image-editor :deep(.v-field) {
    border: var(--field-border);
    border-radius: 10px;
    background: var(--white);
    color: var(--ink);
}
.image-editor :deep(.v-field--focused) {
    border-color: var(--green);
}
.image-editor small {
    color: var(--muted);
}
.image-editor .link {
    margin-top: 8px;
    font-size: 14px;
}
.actions {
    flex-wrap: wrap;
}
.actions .delete {
    margin-left: auto;
    color: #a12c32;
}
.fields {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(120px, 1fr);
    gap: var(--gap);
}
textarea {
    resize: vertical;
}
ul {
    margin: 0;
    padding: 0;
    list-style: none;
}
li {
    padding: 10px 0;
    border-bottom: var(--border);
}
button:disabled {
    opacity: 0.6;
    cursor: default;
}
@media (min-width: 901px) {
    aside {
        position: sticky;
        top: 20px;
    }
}
@media (max-width: 900px) {
    .statistics {
        grid-template-columns: 1fr;
        padding: 20px;
    }
    aside {
        grid-row: 1;
    }
}
@media (max-width: 500px) {
    .statistics dl {
        grid-template-columns: 1fr 1fr;
    }
    .statistics .row {
        flex-wrap: wrap;
    }
    .image-editor {
        grid-template-columns: 1fr;
    }
    .image-editor .photo {
        width: 96px;
    }
    .fields {
        grid-template-columns: 1fr;
    }
    .line > div {
        flex-basis: 45%;
    }
}
</style>
