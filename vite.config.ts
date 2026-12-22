import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// GitHub Pages serves the site from /<repository>/. CI passes the repository name in,
// so renaming the repository needs no code change.
const base = process.env.BASE_PATH ?? '/thoughtofday/';

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  test: { environment: 'jsdom', include: ['tests/**/*.test.ts?(x)'] },
});
