import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Vendored ThreeUI sources, kept byte-exact (hash-tested in tests/unit/janji-tahun-baru.test.ts).
    "src/templates/janji-tahun-baru/threeui/**",
    "public/janji-tahun-baru/**",
  ]),
]);

export default eslintConfig;
