import './assets/main.css'

import { VueQueryPlugin } from '@tanstack/vue-query'
import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { queryClient } from './shared/query-client'

// A new version went up and a page of this one is no longer on the server.
window.addEventListener('vite:preloadError', () => window.location.reload())

createApp(App).use(VueQueryPlugin, { queryClient }).use(router).mount('#app')
