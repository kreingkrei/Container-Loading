import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // React core — loaded first
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          // Three.js and 3D libs — only loaded when user opens a loading plan
          'vendor-three': ['three', '@react-three/fiber', '@react-three/drei'],
          // State management
          'vendor-zustand': ['zustand'],
          // HTTP client
          'vendor-axios': ['axios'],
        },
      },
    },
    // Raise warning threshold slightly; Three.js is inherently large
    chunkSizeWarningLimit: 700,
  },
});
