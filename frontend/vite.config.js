import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const local = { host: 'localhost', port: 5173, strictPort: true };

export default defineConfig({
  plugins: [react()],
  server: local,
  preview: local,
});
