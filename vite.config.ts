import { defineConfig } from 'vite';
export default defineConfig({ base: './', build: { target: 'es2022', sourcemap: false, chunkSizeWarningLimit: 1400 }, server: { port: 5173 }, preview: { port: 4173 } });
