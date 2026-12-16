import { defineConfig } from "vite";
import { resolve } from "node:path";
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        conveyor: resolve(import.meta.dirname, "conveyor/index.html"),
        tank: resolve(import.meta.dirname, "tank/index.html"),
      },
    },
  },
});
