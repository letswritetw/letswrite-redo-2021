import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// 用相對路徑，GitHub Pages 專案頁（https://<帳號>.github.io/<repo>/）改 repo 名稱也不會壞
export default defineConfig({
  base: './',
  plugins: [vue()],
})
