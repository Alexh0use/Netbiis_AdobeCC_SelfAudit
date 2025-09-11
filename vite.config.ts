import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/Netbiis_AdobeCC_SelfAudit/"   // ← nombre EXACTO del repo
  // 👈 SIN build.outDir
});
