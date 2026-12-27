// 文件说明：应用入口：创建 Vue 应用并挂载 Pinia
import { createSSRApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import './mock'
import './styles/global.scss'

export function createApp() {
  const app = createSSRApp(App)
  app.use(createPinia())
  return { app }
}
