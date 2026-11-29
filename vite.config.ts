import { readFileSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), {
    name: "marketdesk-tab-version",
    transformIndexHtml: (html) => html.replace("%APP_VERSION%", version),
  }],
  server: {
    proxy: {
      "/api/v1": {
        target: process.env.MARKETDESK_API_TARGET || "http://127.0.0.1:8000",
        // Preserve the browser-facing Host for the local reports origin check.
        changeOrigin: false,
      },
    },
  },
});
