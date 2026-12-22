import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// ESM-safe path resolution (the package is "type": "module", so
// __dirname does not exist here).
const fromRoot = (path: string) =>
  fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  base: "/",
  build: {
    rollupOptions: {
      input: {
        main: fromRoot("./index.html"),
        artists: fromRoot("./artists/index.html"),
        spaces: fromRoot("./spaces/index.html"),
      },
    },
  },
});
