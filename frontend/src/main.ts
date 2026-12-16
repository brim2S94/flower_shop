import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createVuetify } from 'vuetify'

import App from './App.vue'
import router from './router'
import { restoreSession } from '@/api/api.service'

const app = createApp(App)

app.use(createPinia())
app.use(createVuetify())
void restoreSession()
app.use(router)

app.mount('#app')
