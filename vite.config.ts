import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc'; // o '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/Netbiis_AdobeCC_SelfAudit/', // el nombre exacto del repo
});
