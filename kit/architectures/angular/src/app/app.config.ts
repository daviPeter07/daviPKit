import { provideHttpClient, withInterceptors } from '@angular/common/http'; // dp:auth
// dp:no-auth| import { provideHttpClient } from '@angular/common/http';
import {
  type ApplicationConfig,
  inject,
  Injectable,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import {
  type NavigationError,
  provideRouter,
  type RouterStateSnapshot,
  TitleStrategy,
  withComponentInputBinding,
  withInMemoryScrolling,
  withNavigationErrorHandler,
} from '@angular/router';
import { provideTanStackQuery } from '@tanstack/angular-query';
import { routes } from './app.routes';
import { expiredSession } from './modules/auth/expired-session'; // dp:auth
import { createQueryClient } from './shared/query-client';

/** "Produtos | __NAME__" */
@Injectable({ providedIn: 'root' })
class PageTitle extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(page: RouterStateSnapshot) {
    const title = this.buildTitle(page);
    this.title.setTitle(title ? `${title} | __NAME__` : '__NAME__');
  }
}

/** A new version went up, and a page of this one is no longer on the server. */
function loadNewVersion({ error, url }: NavigationError) {
  if (/dynamically imported module|module script failed/i.test(String(error))) {
    window.location.assign(url);
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([expiredSession])), // dp:auth
    // dp:no-auth| provideHttpClient(),
    provideTanStackQuery(createQueryClient),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
      withNavigationErrorHandler(loadNewVersion),
    ),
    { provide: TitleStrategy, useExisting: PageTitle },
  ],
};
