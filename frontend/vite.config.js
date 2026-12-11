import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  server: {
    // Keep the same ports as the MERN tutorial: Vite on 3000, API on 4000.
    port: 3000,
    strictPort: true,
    // Requests starting with /api are forwarded to the Express backend,
    // which avoids cross-origin requests during development.
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
  plugins: [react()],
});
