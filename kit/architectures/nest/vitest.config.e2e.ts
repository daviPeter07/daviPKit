import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    globalSetup: './test/database.ts',
    include: ['**/*.e2e-spec.ts'],
  },
});
