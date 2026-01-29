import { createApp } from 'vue'
import App from './App.vue'
import router from './router'

// Import Bootstrap CSS and JS
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'

// Import Bootstrap Icons
import 'bootstrap-icons/font/bootstrap-icons.css'

// Import Oruga UI
import Oruga from '@oruga-ui/oruga-next'
import '@oruga-ui/theme-bootstrap/dist/bootstrap.css'

// Import global styles
import '@/assets/styles.css'

const app = createApp(App)

app.use(router)
app.use(Oruga)

app.mount('#app')
