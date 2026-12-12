// Node.js 24. Только локальный API. Запуск: node seed-flowers.mjs
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
const base = 'http://127.0.0.1:5000'
const catalog = {
    Розы: [
        ['Бархат', 'velvet', 2990, '15 бордовых роз в матовой упаковке.'],
        ['Первый снег', 'snow', 3950, '21 белая роза с веточками эвкалипта.'],
        ['Персиковый сад', 'peach', 1850, '7 персиковых кустовых роз в крафтовой бумаге.'],
        ['Румянец', 'blush', 2450, '11 нежно-розовых роз с атласной лентой.'],
    ],
    Тюльпаны: [
        ['Лимонад', 'lemon', 1390, '11 жёлтых тюльпанов с зелёной лентой.'],
        ['Сиреневый вечер', 'lilac', 2190, '17 лиловых тюльпанов в светлой упаковке.'],
        ['Весеннее утро', 'morning', 1790, '15 белых и розовых тюльпанов.'],
        ['Апрель', 'april', 3290, '25 махровых тюльпанов коралловых оттенков.'],
    ],
    'Сборные букеты': [
        ['Летний луг', 'meadow', 1590, 'Ромашки, васильки и зелень в крафтовой бумаге.'],
        ['Облако', 'cloud', 2790, 'Голубая гортензия с белой эустомой и гипсофилой.'],
        ['Медовый закат', 'sunset', 3490, 'Подсолнухи, оранжевые герберы и солидаго.'],
        ['Пудра', 'powder', 4590, 'Розовые пионы, кремовые розы и веточки эвкалипта.'],
    ],
    'Комнатные растения': [
        ['Монстера', 'monstera', 3200, 'Монстера делициоза высотой 50 см в горшке диаметром 17 см.'],
        ['Фикус Робуста', 'ficus', 2100, 'Каучуконосный фикус с крупными глянцевыми листьями.'],
        ['Хавортия', 'haworthia', 590, 'Миниатюрный суккулент в керамическом кашпо.'],
        ['Орхидея', 'orchid', 2650, 'Белый фаленопсис с двумя цветоносами.'],
    ],
}
let token
async function request(path, data) {
    const method = data ? 'POST' : 'GET'
    const res = await fetch(base + path, {
        method,
        redirect: 'error',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(15000),
    })
    const result = await res.json().catch(() => null)
    if (!res.ok || !result)
        throw Error(method + ' ' + path + ' ' + res.status + ' ' + (result?.message ?? 'Проверь API'))
    return result
}
async function login() {
    let mute = false
    const output = new Writable({
        write(chunk, encoding, done) {
            if (!mute) process.stdout.write(chunk)
            done()
        },
    })
    const rl = createInterface({ input: process.stdin, output, terminal: true })
    try {
        const email = (await rl.question('Email администратора магазина: ')).trim()
        process.stdout.write('Пароль (ввод скрыт): ')
        mute = true
        const password = await rl.question('')
        return await request('/auth/login', { email, password })
    } finally {
        rl.close()
        console.log()
    }
}
async function main() {
    const auth = await login()
    if (auth.role !== 'admin' || !auth.accessToken) throw Error('Нужна роль admin. После назначения войди заново.')
    token = auth.accessToken
    const categories = await request('/admin/categories')
    const existing = new Set((await request('/admin/products')).map(p => p.product_name))
    let added = 0,
        skipped = 0
    for (const [name, items] of Object.entries(catalog)) {
        const category = categories.find(c => c.name === name) ?? (await request('/admin/categories', { name }))
        const category_id = Number(category.id)
        if (!Number.isSafeInteger(category_id) || category_id < 1) throw Error('Нет корректного ID для ' + name)
        for (const [product_name, slug, price, product_description] of items) {
            if (existing.has(product_name)) {
                skipped++
                continue
            }
            console.log('Добавляю:', product_name)
            await request('/admin/products', {
                product_name,
                product_image: slug + '.jpg',
                product_description,
                category_id,
                price,
            })
            added++
        }
    }
    const products = await request('/products')
    const names = new Set(products.map(p => p.product_name))
    const missing = Object.values(catalog)
        .flat()
        .filter(([name]) => !names.has(name))
    console.log('Добавлено:', added, 'Пропущено:', skipped, 'Всего в каталоге:', products.length)
    if (missing.length) throw Error('Не найдены в GET /products: ' + missing.map(row => row[0]).join(', '))
    console.log('Все 16 товаров доступны через GET /products')
}
main().catch(e => {
    console.error(e.message, e.cause?.message ?? '')
    process.exitCode = 1
})
