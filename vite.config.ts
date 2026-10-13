import path from 'node:path'
import { alphaTab } from '@coderline/alphatab-vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// ⚠️ Vite 必须留在 7.x，不要「升级」。
// 两个各自独立的原因：
//   1. @coderline/alphatab-vite 1.8.3/1.8.4 在 Vite 8（rolldown）下 `vite build` 直接崩
//      （上游 issue #2768，rolldown native binding）。
//   2. @vitejs/plugin-react 6.x 的 peerDependencies 是 `vite: ^8`。也就是说随手动
//      plugin-react 一起升，同样会把你推向 Vite 8。
// ^7.3.7 是主版本锁定的，永远不会解析到 8。
export default defineConfig({
  plugins: [react(), alphaTab()],

  // Vite 7 的 KNOWN_ASSET_TYPES 里没有 gp*，不显式声明的话
  // `?url` 导入的 .gp 不会被当成资产发射出去。
  assetsInclude: ['**/*.gp', '**/*.gp3', '**/*.gp4', '**/*.gp5', '**/*.gpx'],

  build: {
    // 谱例一律发射成独立文件，永不内联成 base64。
    // 默认阈值是 4KB，而「一条练习」这种小谱例正好在阈值以下——不钉死的话，
    // 小谱例会悄悄变成 bundle 里的一坨 base64，真曲子则不会，行为随文件大小漂移。
    assetsInlineLimit: (filePath) => (filePath.endsWith('.gp') ? false : undefined),
  },

  // 固定端口：掌握状态存在 localStorage 里，而 localStorage 按源隔离、端口算在源里。
  // 端口一旦静默漂移，练习历史就无声无息地换了地方。strictPort 让漂移变成报错。
  server: { port: 5273, strictPort: true },

  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
})
