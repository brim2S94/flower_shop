import { createApp } from 'vue' // Создаёт приложение из корневого компонента.
import { createPinia } from 'pinia' // Общее состояние корзины и избранного.
import { createVuetify } from 'vuetify' // Компоненты интерфейса, включая выбор фото товара.

import App from './App.vue' // Общий макет всех страниц.
import router from './router' // Выбирает страницу по адресу в браузере.
import { restoreSession } from '@/api/api.service' // Восстанавливает вход по refresh-cookie.

const app = createApp(App)

// Подключаем плагины до первого отображения компонентов.
app.use(createPinia())
app.use(createVuetify())

// Публичные страницы могут открыться сразу. Для личных страниц роутер дождётся этой же проверки.
void restoreSession()
app.use(router)

// Связываем приложение с элементом <div id="app"> в index.html.
app.mount('#app')
