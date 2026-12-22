import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        artists: resolve(__dirname, "artists/index.html"),
        spaces: resolve(__dirname, "spaces/index.html"),
      },
    },
  },
});
