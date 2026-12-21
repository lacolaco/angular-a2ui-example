import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Inbox } from './inbox';

@Component({
  selector: 'app-root',
  imports: [Inbox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <strong>サポートデスク</strong>
    </header>
    <main>
      <app-inbox />
    </main>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-rows: auto 1fr;
      height: 100vh;
      font-family: system-ui, sans-serif;
      color: #1f2937;
    }
    header {
      padding: 12px 20px;
      border-bottom: 1px solid #e5e7eb;
    }
    main {
      overflow: hidden;
    }
  `,
})
export class App {}
