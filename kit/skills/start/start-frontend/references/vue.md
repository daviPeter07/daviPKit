# Vue

## Create

Run it inside `apps`. With `apps/web` as the name, the tool stops to ask for another package name:

```sh
mkdir -p apps && cd apps
npx create-vue@latest web --ts --router --vitest --eslint --prettier
cd web
npm install
npm i tailwindcss @tailwindcss/vite @fontsource-variable/geist
```

Before you add shadcn-vue:

1. In `vite.config.ts`, import `tailwindcss from '@tailwindcss/vite'` and add `tailwindcss()` to `plugins`.
2. Replace the content of `src/assets/main.css` with `@import 'tailwindcss';` and delete `src/assets/base.css`.
3. Add the alias to the root `tsconfig.json` too. It is already in `tsconfig.app.json`, but shadcn-vue only reads the root and stops with `No import alias found`:

```json
"compilerOptions": { "paths": { "@/*": ["./src/*"] } }
```

Then:

```sh
npx shadcn-vue@latest init -d -y
npx shadcn-vue@latest add button -y
```

After `init`:

- In `main.css`, replace the `@import url('https://fonts.googleapis.com/...')` line with `@import '@fontsource-variable/geist';`. The theme asks for `Geist Variable`, a name that the Google file does not provide.
- In `eslint.config.ts`, add this as the last item, because the generated components have one-word names:

```ts
  {
    // Written by shadcn-vue.
    files: ['src/components/ui/**/*.vue'],
    rules: { 'vue/multi-word-component-names': 'off' },
  },
```

## API

In `vite.config.ts`:

```ts
  server: {
    // The browser only talks to this origin, so the session cookie just works.
    proxy: { '/api': process.env.API_URL ?? 'http://localhost:3001' },
  },
```

The proxy exists only in development. In production, the server that delivers the files forwards `/api` to the backend. Tell the user this.

## Rules of the framework

- Use `<script setup lang="ts">` and the Composition API.
- Load each route with `() => import(...)`.
- Page, filters and order of a list live in the URL (`route.query`). TanStack Query keeps the pages that were already seen.
- Add Pinia only when state is really shared between modules.
- Delete the demo: `HelloWorld.vue`, `TheWelcome.vue`, `WelcomeItem.vue`, the `icons` folder, their test and the views that use them.

## Check

```sh
npm run lint && npx vitest run && npm run build
npm run dev   # http://localhost:5173
```
