import axios from 'axios'

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
})

class ApiService {
    static get(url: string, config?: object) {
        return api.get(url, config)
    }

    static post(url: string, data?: object, config?: object) {
        return api.post(url, data, config)
    }
}
api.interceptors.response.use(
    response => response,
    async error => {
        const originalRequest = error.config

        // Не обрабатываем refresh для самого запроса на обновление токенов
        if (
            error.response?.status === 401 &&
            !originalRequest._retry &&
            !originalRequest.url.includes('/auth/refresh')
        ) {
            originalRequest._retry = true
            try {
                await api.get('/auth/refresh')
                return api(originalRequest)
            } catch (error) {
                // window.location.href = 'http://localhost:5173/login'
                return Promise.reject(error)
            }
        }

        // Если ошибка на самом refresh-запросе
        if (error.response?.status === 401 && originalRequest.url.includes('/auth/refresh')) {
            // window.location.href = 'http://localhost:5173/login'
            return Promise.reject(error)
        }

        // Любые другие 401 по деталям (можно оставить твой message check)
        if (
            error.response &&
            (error.response.data?.message === 'Unauthorized' || error.response.data?.message === 'Invalid token')
        ) {
            // window.location.href = 'http://localhost:5173/physics/#/login'
            return Promise.reject(error)
        }

        return Promise.reject(error)
    }
)
