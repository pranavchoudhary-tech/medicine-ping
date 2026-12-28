import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  root: 'web',
  plugins: [react()],
  // Vite may only send the screens and the packages, never the database folder or .env.
  server: { fs: { allow: ['.', '../node_modules'] } },
});
