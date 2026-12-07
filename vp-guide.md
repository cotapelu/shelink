Dùng thuần npm của Node.js với Vite+ (vp) trong dự án Next.js hoàn toàn mượt mà. Khi dự án của bạn có file package-lock.json, vp sẽ tự động nhận diện và bọc npm bên dưới để đảm bảo tính đồng nhất. [1] (https://viteplus.dev/guide/package-management/install), [2] (https://www.npmjs.com/package/vite-plus), [3] (https://www.npmjs.com/package/vite-plus-cli)
Dưới đây là full hướng dẫn chuẩn từng bước dành riêng cho luồng dùng npm trong dự án Next.js + Vite+ (vp).

Bước 1: Cài đặt thư viện vào dự án Next.js bằng npm

Mở terminal tại thư mục gốc dự án Next.js (nơi chứa package.json và package-lock.json) và chạy lệnh:
bash
npm install -D vite-plus jsdom @testing-library/react @testing-library/dom
Use code with caution.
(Nếu dự án cũ đang có sẵn ESLint, Prettier, Husky, bạn chạy thêm npx vp migrate để nó tự động dọn dẹp file config cũ và gộp hết vào vite.config.ts). [1] (https://viteplus.dev/), [2] (https://www.npmjs.com/package/vite-plus)

Bước 2: Cấu hình package.json chuẩn cho npm

Mở file package.json và cập nhật lại toàn bộ mục "scripts" để gọi vp thông qua npm run: [1] (https://nodejs.org/learn/getting-started/an-introduction-to-the-npm-package-manager), [2] (https://www.npmjs.com/package/vite-plus)
json
{
  "scripts": {
    "prepare": "vp hooks enable",
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "vp lint",
    "format": "vp fmt",
    "check": "vp check --fix",
    "check:ci": "vp check",
    "test": "vp test",
    "test:run": "vp test run"
  }
}
Use code with caution.
• Lưu ý: Khi chạy npm install, npm sẽ tự động kích hoạt script "prepare" để cài đặt Git hook chống lỗi trước khi commit. [1] (https://nodejs.org/learn/getting-started/an-introduction-to-the-npm-package-manager)

Bước 3: Tạo file cấu hình duy nhất vite.config.ts

Tạo file vite.config.ts ở thư mục gốc dự án Next.js. File này sẽ thay thế toàn bộ .eslintrc, .prettierrc, vitest.config.ts và .husky:
ts
import { defineConfig } from 'vite-plus';
import path from 'path';

export default defineConfig({
  // Hỗ trợ alias '@/*' của Next.js khi chạy Vitest
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'), // Đổi thành './' nếu dự án không dùng thư mục src
    },
  },

  // 1. PRE-COMMIT HOOK: Tự động sửa lỗi & check code trước khi git commit
  staged: {
    '*.{ts,tsx,js,jsx,json,css,md}': 'vp check --fix',
  },

  // 2. LINTER (Oxlint): Bật sẵn bộ luật của Next.js, React và TypeScript
  lint: {
    plugins: ['eslint', 'typescript', 'unicorn', 'oxc', 'react', 'nextjs'],
    ignorePatterns: ['.next/**', 'out/**', 'build/**', 'next-env.d.ts', 'node_modules/**'],
    options: {
      typeAware: true, // Kiểm tra lỗi nâng cao theo kiểu dữ liệu
      typeCheck: true, // Chạy trình kiểm tra TypeScript siêu tốc (tsrs / tsgo)
    },
    rules: {
      'nextjs/no-img-element': 'warn',
      'nextjs/no-html-link-for-pages': 'error',
      'nextjs/no-sync-scripts': 'error',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },

  // 3. FORMATTER (Oxfmt): Chuẩn Prettier
  fmt: {
    semi: true,
    singleQuote: true,
    tabWidth: 2,
    trailingComma: 'es5',
    printWidth: 100,
    ignorePatterns: ['.next/**', 'node_modules/**', 'package-lock.json'],
  },

  // 4. UNIT & COMPONENT TEST (Vitest)
  test: {
    environment: 'jsdom',
    globals: true,
    exclude: ['**/node_modules/**', '**/.next/**', '**/e2e/**'],
  },
});
Use code with caution.

Bước 4: Kích hoạt Git Hook ngay lập tức

Chạy lệnh sau 1 lần để kích hoạt hệ thống chặn code lỗi mỗi khi git commit (hoặc chạy npm run prepare):
bash
npm run prepare
Use code with caution.
(Nếu trước đó dự án có cài Husky, chạy thêm git config --unset core.hooksPath trước rồi mới chạy npm run prepare).

Bước 5: Cấu hình VS Code để lưu file là tự Format & Fix lỗi

1. Vào tab Extensions (Ctrl + Shift + X) trong VS Code, tìm và cài gói Vite Plus Extension Pack (hoặc cài extension Oxc và Vitest).
2. Tắt/gỡ extension ESLint và Prettier cũ trong workspace này để tránh xung đột.
3. Tạo file .vscode/settings.json với nội dung:
json
{
  "editor.defaultFormatter": "oxc.oxc-vscode",
  "editor.formatOnSave": true,
  "editor.formatOnSaveMode": "file",
  "editor.codeActionsOnSave": {
    "source.fixAll.oxc": "always"
  },
  "npm.scriptRunner": "npm"
}
Use code with caution.

Bước 6: Cấu hình GitHub Actions (CI/CD) với npm

Nếu đẩy code lên GitHub và muốn tự động chạy check bằng npm, tạo file .github/workflows/ci.yml:
yaml
name: Next.js CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: '24'
          cache: 'npm'

      # Cài đặt gói từ package-lock.json
      - run: npm ci

      # Chạy Format check + Oxlint + Type-check
      - run: npm run check:ci

      # Chạy Unit Test
      - run: npm run test:run

      # Build Next.js
      - run: npm run build
Use code with caution.

Bộ lệnh npm dùng hàng ngày của bạn:

• Chạy server dev: npm run dev (chạy Next.js Turbopack)
• Quét và tự động sửa toàn bộ code (Format + Lint + Check Type): npm run check
• Chạy Unit Test: npm test
• Cài thêm thư viện mới: npm install <tên-gói> (bình thường như mọi khi)
• Đóng gói bản Production: npm run build
Bạn có đang gặp lỗi gì khi chạy thử lệnh npm run check đầu tiên không, hoặc bạn muốn mình hướng dẫn thêm cách cấu hình alias đường dẫn (tsconfig.json) hay E2E test Playwright bằng npm?
