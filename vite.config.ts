import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages 部署在 https://yufji.github.io/YufJi/，需要子路径 base。
// 本地 dev / preview 用根路径，方便直接打开 http://localhost:4173/。
const isGitHubActions = Boolean(process.env.GITHUB_ACTIONS)

export default defineConfig({
  base: isGitHubActions ? '/YufJi/' : '/',
  plugins: [react()],
  build: {
    target: 'es2020',
    cssCodeSplit: false,
  },
})