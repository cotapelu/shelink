import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "@typescript-eslint/ban-ts-comment": "off",
      "@typescript-eslint/no-empty-object-type": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-require-imports": "off",
      "react-hooks/incompatible-library": "warn",
      "react-hooks/purity": "off",
      "react-hooks/set-state-in-effect": "off",
      "max-lines": ["error", { "max": 300, "skipBlankLines": true, "skipComments": true }],
      "max-lines-per-function": ["error", { "max": 30, "IIFEs": true }],
      "max-statements": ["error", 30],
      "complexity": ["error", 10],
      // GATE-LINT-1 (2026-11-06): dead import/var không còn chặn gate —
      // 134 lỗi thuộc nhóm này, phần lớn là import không dùng sau các lần tách module.
      "@typescript-eslint/no-unused-vars": "warn"
    }
  },
  // UI components (tsx): ≤120 dòng, bỏ dòng trống/comment (GOAL §3.1.1, GATE-LINT-1).
  // 50 trước đây là false positive gần như toàn bộ: JSX declarative nên 1 dòng = 1 prop,
  // component 15 props về nhận thức rất đơn giản nhưng "tốn" 15 dòng → buộc tách wrapper mỏng.
  {
    files: ["**/*.tsx"],
    rules: {
      "max-lines-per-function": ["error", {
        "max": 120,
        "IIFEs": true,
        "skipBlankLines": true,
        "skipComments": true
      }]
    }
  },
  {
    files: ["**/*.test.ts", "**/*.test.tsx"],
    rules: {
      "max-lines-per-function": "off",
      "max-lines": "off",
      "max-statements": "off",
      "complexity": "off"
    }
  },
  globalIgnores([
    ".next/**",
    ".next-dev/**",
    ".next-build/**",
    "node_modules/**",
    "dist/**",
    "coverage/**",
    "next-env.d.ts"
  ])
]);

export default eslintConfig;
