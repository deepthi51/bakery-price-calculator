import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The proxy sends any request starting with /api to the Express server,
// so the React code can call fetch('/api/...') without CORS problems in development.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': 'http://localhost:5000' },
  },
});
