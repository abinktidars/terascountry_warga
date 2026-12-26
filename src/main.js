import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import { router } from './router'

try { document.documentElement.dataset.theme = localStorage.getItem('theme') || 'light' } catch {}

createApp(App).use(router).mount('#app')
