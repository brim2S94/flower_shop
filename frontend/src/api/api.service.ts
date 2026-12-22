// Axios отправляет HTTP-запросы. Типы описывают параметры запроса, ответ и конфигурацию перехватчика.
import axios, { type AxiosRequestConfig, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { ref } from 'vue' // Позволяет компонентам реагировать на смену пользователя и роли.
import productPlaceholder from '@/assets/icons/logo.svg' // Заглушка для товара без фото.
import type { RefreshResponse } from '@/types/auth.types' // Формат ответа при обновлении токена.

const api = axios.create({
    // В Docker путь /api ведёт через Caddy к Express. При разработке можно указать адрес API напрямую.
    baseURL: import.meta.env.VITE_API_URL,
    // Браузер сам отправляет refresh-cookie на API. Заголовок Authorization для каждого запроса заполняем ниже.
    withCredentials: true,
})

export function productImageUrl(path?: string | null) {
    if (!path) return productPlaceholder
    // Загруженные фото раздаёт сервер API, а встроенные картинки доступны по пути на сайте.
    return path.startsWith('/uploads/products/') ? api.getUri({ url: path }) : path
}

// Токен хранится в памяти вкладки. После перезагрузки restoreSession запрашивает новый по cookie.
let accessToken: string | null = null
let refreshRequest: Promise<string> | null = null
let sessionRestored = false
let restoreRequest: Promise<void> | null = null
export const sessionRole = ref<'user' | 'admin' | null>(null)
export const sessionUserId = ref<string | null>(null)
type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean }

function refreshAccessToken(): Promise<string> {
    // Если несколько запросов получили 401 одновременно, они ждут один и тот же refresh.
    if (!refreshRequest) {
        refreshRequest = api
            .post<RefreshResponse>('/auth/refresh')
            .then(response => {
                accessToken = response.data.accessToken
                sessionRole.value = response.data.role
                sessionUserId.value = response.data.userId
                return accessToken
            })
            .catch(error => {
                if (axios.isAxiosError(error) && error.response?.status === 401) {
                    accessToken = null
                    sessionRole.value = null
                    sessionUserId.value = null
                }
                throw error
            })
            .finally(() => {
                refreshRequest = null
            })
    }
    return refreshRequest
}

export function restoreSession(): Promise<void> {
    // Роутер и магазин запускаются параллельно. При старте вкладки им нужна одна проверка сессии.
    if (sessionRestored) return Promise.resolve()
    if (!restoreRequest) {
        restoreRequest = refreshAccessToken()
            .then(() => {
                sessionRestored = true
            })
            .catch(error => {
                sessionRestored = axios.isAxiosError(error) && error.response?.status === 401
            })
            .finally(() => {
                restoreRequest = null
            })
    }
    return restoreRequest
}

export async function logoutSession(): Promise<void> {
    await api.delete('/auth/logout')
    accessToken = null
    sessionRole.value = null
    sessionUserId.value = null
    sessionRestored = true
}

api.interceptors.response.use(
    response => {
        if (response.config.url?.endsWith('/auth/login')) {
            // Логин отдаёт JWT в заголовке, а refresh возвращает его ещё и в теле ответа.
            const authorization = response.headers.authorization

            if (authorization?.startsWith('Bearer ')) {
                accessToken = authorization.slice('Bearer '.length)
            }
            sessionRole.value = response.data.role
            sessionUserId.value = response.data.userId
            sessionRestored = true
        }
        return response
    },
    async error => {
        if (!axios.isAxiosError(error)) return Promise.reject(error)
        const originalRequest = error.config as RetryConfig | undefined
        const url = originalRequest?.url ?? ''

        // Один запрос повторяем только раз. Если сам refresh вернул 401, повторный refresh зациклил бы запросы.
        if (
            error.response?.status === 401 &&
            originalRequest &&
            !originalRequest._retry &&
            !['/auth/refresh', '/auth/login', '/auth/register', '/auth/logout'].some(path => url.endsWith(path))
        ) {
            originalRequest._retry = true
            const previousUser = sessionUserId.value
            try {
                await refreshAccessToken()
                // Пока шёл refresh, пользователь мог сменить аккаунт в другой вкладке.
                if (previousUser && sessionUserId.value !== previousUser) throw error
                // Повтор снова проходит через request-интерсептор и получает свежий Authorization.
                return api(originalRequest)
            } catch (error) {
                return Promise.reject(error)
            }
        }
        return Promise.reject(error)
    }
)

api.interceptors.request.use(
    config => {
        if (accessToken) {
            config.headers.Authorization = `Bearer ${accessToken}`
        }
        return config
    },
    error => {
        return Promise.reject(error)
    }
)

export class ApiService {
    static get<TResponse = unknown>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<TResponse>> {
        return api.get(url, config)
    }

    // TData описывает отправляемое тело, TResponse — поле response.data. Эти типы не проверяют JSON во время выполнения.
    static post<TResponse = unknown, TData = unknown>(
        url: string,
        data?: TData,
        config?: AxiosRequestConfig<TData>
    ): Promise<AxiosResponse<TResponse>> {
        return api.post<TResponse, AxiosResponse<TResponse>, TData>(url, data, config)
    }

    static put<TResponse = unknown, TData = unknown>(url: string, data: TData): Promise<AxiosResponse<TResponse>> {
        return api.put<TResponse, AxiosResponse<TResponse>, TData>(url, data)
    }

    static delete<TResponse = unknown>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<TResponse>> {
        return api.delete<TResponse, AxiosResponse<TResponse>>(url, config)
    }
}
