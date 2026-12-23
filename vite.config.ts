import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 使用相對路徑 './' 以確保未來部署至 GitHub Pages（不論 repo 子路徑為何）都能正常載入資源
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: false,
  },
});
