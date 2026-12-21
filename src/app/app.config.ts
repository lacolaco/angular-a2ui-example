import { ApplicationConfig, inject, Injector, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { BasicCatalog, provideA2UI, provideMarkdownRenderer } from '@a2ui/angular';
import { renderMarkdown } from '@a2ui/markdown-it';
import { appButtonImplementation } from './app-button';
import { routes } from './app.routes';
import { CannedAgent } from './canned-agent';
import { supportCatalog } from './customer-card';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideA2UI(() => {
      const injector = inject(Injector);
      return {
        // BasicCatalog's default component map keys entries by lowercase name ('button').
        catalogs: [new BasicCatalog({ components: { button: appButtonImplementation } }), supportCatalog],
        actionHandler: (action) => void injector.get(CannedAgent).send({ version: '1.0', action }),
      };
    }),
    provideMarkdownRenderer(renderMarkdown),
  ],
};
