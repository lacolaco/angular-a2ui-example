import { ApplicationConfig, inject, Injector, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { BasicCatalog, provideA2UI, provideMarkdownRenderer } from '@a2ui/angular';
import { renderMarkdown } from '@a2ui/markdown-it';
import { routes } from './app.routes';
import { MockAgent } from './mock-agent';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideA2UI(() => {
      const injector = inject(Injector);
      return {
        catalogs: [new BasicCatalog()],
        actionHandler: (action) => injector.get(MockAgent).send({ version: '1.0', action }),
      };
    }),
    provideMarkdownRenderer(renderMarkdown),
  ],
};
