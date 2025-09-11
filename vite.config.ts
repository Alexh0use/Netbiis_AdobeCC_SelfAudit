import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/Netbiis_AdobeCC_SelfAudit/",
  build: { outDir: "docs" }   // ← MUY importante para GitHub Pages
});
