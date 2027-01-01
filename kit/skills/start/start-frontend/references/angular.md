# Angular

## Create

`ng new` takes a name and a folder:

```sh
npx @angular/cli@latest new web --directory apps/web --style=tailwind --ssr=false --skip-git --defaults
cd apps/web
npm i -D @spartan-ng/cli
npx ng g @spartan-ng/cli:init --theme=neutral --defaults
```

Create `components.json` before the first component, or the generator stops to ask for the import alias:

```json
{
  "componentsPath": "libs/ui",
  "importAlias": "@spartan-ng/helm"
}
```

```sh
npx ng g @spartan-ng/cli:ui button --defaults
```

Each component goes to `libs/ui` and is imported from `@spartan-ng/helm/<component>`:

```ts
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HlmButtonImports],
  templateUrl: './app.html',
})
export class App {}
```

```html
<button hlmBtn>Continue</button>
```

The code in `libs/ui` belongs to the project and may be edited.

## API

`proxy.conf.json`:

```json
{ "/api": { "target": "http://localhost:3001" } }
```

```sh
npx ng config projects.web.architect.serve.options.proxyConfig proxy.conf.json
```

The proxy exists only in development. In production, the server that delivers the files forwards `/api` to the backend. Tell the user this.

## Test

`src/app/app.spec.ts`:

```ts
import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  it('shows the title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('App');
  });
});
```

## Rules of the framework

- Standalone components, `inject()`, signals, `input()` and `output()`. No NgModules.
- Use the built-in control flow (`@if`, `@for` with `track`).
- Load each module with `loadChildren` or `loadComponent`.
- Page, filters and order of a list live in the URL (query params).
- Write the title and the language in `src/index.html`.

## Check

```sh
npx ng build && npx ng test --watch=false
npx ng serve   # http://localhost:4200
```
