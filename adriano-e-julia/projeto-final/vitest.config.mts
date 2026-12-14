import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const raiz = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": raiz,
      // "server-only" só faz sentido no bundle do Next; nos testes do servidor vira um módulo vazio.
      "server-only": fileURLToPath(new URL("tests/servidor/server-only-vazio.ts", import.meta.url)),
    },
  },
  test: {
    passWithNoTests: true,
    projects: [
      {
        extends: true,
        test: { name: "servidor", environment: "node", include: ["tests/servidor/**/*.test.ts"] },
      },
      {
        extends: true,
        test: {
          name: "ui",
          environment: "jsdom",
          include: ["tests/ui/**/*.test.{ts,tsx}"],
          setupFiles: ["tests/ui/setup.ts"],
        },
      },
      {
        // Precisa do Supabase local (`npx supabase start`): fica fora do `npm test` (TD-18).
        extends: true,
        test: {
          name: "integracao",
          environment: "node",
          include: ["tests/integracao/**/*.test.ts"],
          setupFiles: ["tests/integracao/setup.ts"],
          testTimeout: 30_000,
          hookTimeout: 60_000,
          fileParallelism: false,
        },
      },
    ],
  },
});
