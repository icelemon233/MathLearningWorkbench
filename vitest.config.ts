import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    env: {
      VITE_SUPABASE_URL: 'https://unit-workbench.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_unit_tests_only',
    },
    include: ['tests/{unit,integration}/**/*.test.ts'],
  },
});
