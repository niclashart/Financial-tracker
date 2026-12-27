import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = dirname(fileURLToPath(import.meta.url));
const webDir = join(root, 'apps/web');
// The ESLint packages are dependencies of the web app.
const { FlatCompat } = createRequire(join(webDir, 'package.json'))('@eslint/eslintrc');
const compat = new FlatCompat({ baseDirectory: webDir });

export default [
  { ignores: ['**/node_modules/**', '**/.next/**', '**/dist/**', '**/src-tauri/**', '**/next-env.d.ts'] },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    settings: { next: { rootDir: webDir }, react: { version: '19' } },
    // Supabase rows are not typed yet; `pnpm db:types` would generate the types.
    rules: { '@typescript-eslint/no-explicit-any': 'warn' },
  },
];
