import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  server: {
    // Keep the same ports as the MERN tutorial: Vite on 3000, API on 4000.
    port: 3000,
    strictPort: true,
    // Vite proxies any request starting with /api to the Express backend,
    // which avoids cross-origin requests during development.
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
  plugins: [react()],
});
