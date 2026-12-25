import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const shared = {
  resolve: { tsconfigPaths: true, alias: { "server-only": new URL("./test/stubs/empty.ts", import.meta.url).pathname } },
};

export default defineConfig({
  test: {
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    projects: [
      { ...shared, test: { name: "unit", environment: "node", include: ["src/**/*.test.ts"], setupFiles: "./test/setup.unit.ts" } },
      {
        ...shared,
        plugins: [react()],
        test: { name: "components", environment: "jsdom", include: ["src/**/*.test.tsx"], setupFiles: "./test/setup.dom.ts" },
      },
    ],
  },
});
