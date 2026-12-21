import { defineConfig } from "vite";

export default defineConfig({
  server: {
    watch: process.env.WMS_POLL === "true" ? { usePolling: true, interval: 350 } : undefined,
    proxy: { "/api": { target: "http://backend:4000", changeOrigin: true } },
  },
});
