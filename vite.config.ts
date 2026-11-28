import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 3000, host: '0.0.0.0' },
  build: {
    rollupOptions: {
      // keep three.js in its own lazily loaded chunk
      output: { manualChunks: id => (id.includes('node_modules/three/') ? 'three' : undefined) },
    },
  },
});
