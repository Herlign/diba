import path from "node:path"
import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    environment: "node",
    include: [
      "src/lib/ordering/**/*.test.ts",
      "src/lib/checkout/**/*.test.ts",
      "src/lib/payments/**/*.test.ts",
      "src/lib/passes/**/*.test.ts",
      "src/lib/auth/**/*.test.ts",
      "src/lib/kitchen/**/*.test.ts",
      "src/lib/rate-limit.test.ts",
    ],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      // server-only throws outside the react-server condition. Tests run in Node.
      "server-only": path.resolve(__dirname, "./src/test/server-only.ts"),
    },
  },
})
