import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// GitHub Pages 專案頁網址為 https://<帳號>.github.io/redo-2021/，所以 base 要設成 repo 名稱
export default defineConfig({
  base: '/redo-2021/',
  plugins: [vue()],
})
