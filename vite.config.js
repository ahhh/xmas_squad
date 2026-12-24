import { defineConfig } from 'vite';
// Relative base, so the build works from any GitHub Pages subpath.
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 3000 } });
