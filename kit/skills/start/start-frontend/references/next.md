# Next.js

## Create

```sh
mkdir -p apps   # the tool fails if the parent folder does not exist
npx create-next-app@latest apps/web --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --yes
cd apps/web
npx shadcn@latest init -d -y
```

In `src/app/layout.tsx`, change `variable: "--font-geist-sans"` to `variable: "--font-sans"`. The theme of shadcn reads that name, and without it the page falls back to a serif font.

`shadcn add <component> -y` brings each component when you need it. Do not add all of them.

## API

Add `rewrites` to the existing `next.config.ts`. **Do not replace the file**: it holds the Tailwind rule, and without it the build fails with `Unknown at rule: @theme`.

```ts
  // The browser only talks to this origin, so the session cookie just works.
  rewrites: async () => [
    {
      source: "/api/:path*",
      destination: `${process.env.API_URL ?? "http://localhost:3001"}/api/:path*`,
    },
  ],
```

`API_URL` is read when the app is built. Server Components do not pass through the rewrite: they call `API_URL` directly and forward the cookie of the request.

## Tests

The template has no test runner. `@types/node` has to go up together, or npm refuses to install Vitest:

```sh
npm i -D @types/node@22 vitest jsdom @testing-library/react @testing-library/jest-dom
npm pkg set scripts.test="vitest run"
```

`vitest.config.mts`:

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: { environment: "jsdom", globals: true, setupFiles: "./vitest.setup.ts" },
});
```

`vitest.setup.ts`:

```ts
import '@testing-library/jest-dom/vitest';
```

`src/app/page.test.tsx`:

```tsx
import { expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import Home from './page';

it('shows the title', () => {
  render(<Home />);
  expect(screen.getByRole('heading', { name: 'App' })).toBeInTheDocument();
});
```

Vitest does not render async Server Components. Test the function that loads the data and the component that shows it separately.

## Rules of the framework

- The installed version ships its own documentation in `node_modules/next/dist/docs/`. Read the page about what you are going to use before you write it.
- Components are Server Components by default. Add `"use client"` only to the smallest part that needs state or events.
- Page, filters and order of a list live in the URL, with nuqs. React Query keeps the pages that were already seen.

## Check

```sh
npm run lint && npm test && npm run build
npm run dev   # http://localhost:3000
```
