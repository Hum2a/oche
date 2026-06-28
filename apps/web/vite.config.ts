import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type PluginOption } from 'vite';

export default defineConfig({
  envDir: path.resolve(__dirname, '../..'),
  plugins: [react(), tailwindcss()] as PluginOption[],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  build: { target: 'es2022', sourcemap: true },
});
