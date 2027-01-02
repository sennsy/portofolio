import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = import.meta.dirname;

function copyStaticAssets() {
  return {
    name: 'copy-static-assets',
    closeBundle() {
      const srcDir = path.resolve(rootDir, 'assets');
      const outDir = path.resolve(rootDir, 'dist', 'assets');
      if (!fs.existsSync(srcDir)) return;
      fs.mkdirSync(outDir, { recursive: true });
      for (const entry of fs.readdirSync(srcDir)) {
        const srcPath = path.join(srcDir, entry);
        const destPath = path.join(outDir, entry);
        if (fs.statSync(srcPath).isFile()) {
          fs.copyFileSync(srcPath, destPath);
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), copyStaticAssets()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    watch: {
      ignored: ['**/.aistudio/**', '**/.agents/**', '**/unslop-story/**', '**/dist/**'],
    },
  },
  optimizeDeps: {
    entries: ['index.html', 'v1/index.html', 'v2/index.html', 'v4/index.html', 'v6/index.html', 'backroom/index.html', 'quiz/index.html'],
    exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'],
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
        v1: path.resolve(rootDir, 'v1/index.html'),
        v2: path.resolve(rootDir, 'v2/index.html'),
        v3: path.resolve(rootDir, 'v3/index.html'),
        v4: path.resolve(rootDir, 'v4/index.html'),
        v5: path.resolve(rootDir, 'v5/index.html'),
        v6: path.resolve(rootDir, 'v6/index.html'),
        backroom: path.resolve(rootDir, 'backroom/index.html'),
        quiz: path.resolve(rootDir, 'quiz/index.html'),
      },
    },
  },
});
