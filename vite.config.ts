import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  base: './',
  build: {
    sourcemap: false,
    modulePreload: {
      // A failed preload of the lazy module itself can survive a reload in
      // WebKit. Let import() request it while preloading its dependencies.
      resolveDependencies(file, deps, { hostType }) {
        return hostType === 'js' ? deps.filter((dep) => dep !== file) : deps;
      },
    },
  },
});
