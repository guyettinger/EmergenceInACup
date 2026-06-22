import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import tsdoc from "eslint-plugin-tsdoc";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    plugins: { tsdoc },
    rules: {
      // Per docs/input/typescript-practices.mdc: no `any`, TSDoc on docs.
      "@typescript-eslint/no-explicit-any": "error",
      "tsdoc/syntax": "warn",
    },
  },
  {
    // Per docs/input/react-practices.mdc: component files use named exports.
    // Next.js App Router files (app/**) legitimately require default exports,
    // so the rule is scoped to components/.
    files: ["components/**/*.{ts,tsx}"],
    rules: {
      "import/no-default-export": "error",
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "node_modules/**",
    ".npm-cache/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
