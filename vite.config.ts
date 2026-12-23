import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: false,
    // The API keeps its own Host check, so the browser sees one origin.
    proxy: {
      // changeOrigin stays off so the API can compare Origin with Host.
      "/api": { target: `http://127.0.0.1:${process.env.API_PORT ?? 8000}`, changeOrigin: false },
    },
  },
  test: {
    include: ["src/**/*.test.ts"],
  },
});
