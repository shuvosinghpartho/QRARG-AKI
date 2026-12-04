import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './assets/styles/custom.css'
import './assets/styles/foundation.css'
import './assets/styles/responsive.css'
import './assets/styles/furrow-light.css'
import './assets/styles/pagination.css'
import { installThemeSync } from './ui/theme.js'
import { installAlertShim } from './ui/toast.js'

installThemeSync(router)
installAlertShim()

createApp(App)
  .use(router)
  .mount('#app')
