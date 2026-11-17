import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "edge-runtime",
    env: {
      CONVEX_CLOUD_URL: "https://test.convex.cloud",
    },
    server: {
      deps: {
        inline: ["convex-test", "@convex-dev/auth"],
      },
    },
  },
});
