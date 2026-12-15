export function formatPrice(price: number | string) {
    return Number(price).toLocaleString('ru-RU') + ' ₽'
}
