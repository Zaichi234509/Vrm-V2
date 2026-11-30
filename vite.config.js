import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    // Preview is served through a proxied *.e2b.app host, so allow any host.
    allowedHosts: true,
    cors: true,
    hmr: { clientPort: 443, protocol: 'wss' },
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1500,
  },
});
