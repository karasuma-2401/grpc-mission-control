import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],

  server: {
    port: 5173,
    strictPort: true,

    proxy: {
      "/api": {
        target: "http://localhost:5100",
        changeOrigin: true,
      },

      "/hubs": {
        target: "http://localhost:5100",
        changeOrigin: true,
        ws: true, // allow vite proxy to connect websocket with DemoHost
      },
    },
  },
});
