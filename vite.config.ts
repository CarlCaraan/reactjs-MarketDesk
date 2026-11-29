import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: { "/api/v1/auth": process.env.MARKETDESK_API_TARGET || "http://127.0.0.1:8000" },
  },
});
