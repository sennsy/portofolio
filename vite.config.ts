import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

const rootDir = import.meta.dirname;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    watch: {
      ignored: ['**/.aistudio/**', '**/.agents/**', '**/dist/**'],
    },
  },
  optimizeDeps: {
    entries: ['index.html', 'quiz/index.html', 'backroom/index.html'],
  },
  resolve: {
    alias: {
      '@': path.resolve(rootDir, '.'),
    },
  },
  build: {
    assetsInlineLimit: 4096,
    rollupOptions: {
      input: {
        main: path.resolve(rootDir, 'index.html'),
        quiz: path.resolve(rootDir, 'quiz/index.html'),
        backroom: path.resolve(rootDir, 'backroom/index.html'),
      },
    },
  },
});
