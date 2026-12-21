import { ChangeDetectionStrategy, Component, computed, inject, Injectable, signal } from '@angular/core';
import {
  AccessibilityTargetDirective,
  CatalogComponent,
  ComponentHostComponent,
  createComponentImplementation,
} from '@a2ui/angular';
import { ButtonApi } from '@a2ui/web_core/v1_0';

// Lives outside AppButton because a surface destroys its components when it leaves the screen.
@Injectable({ providedIn: 'root' })
export class SentButtons {
  private readonly keys = signal<ReadonlySet<string>>(new Set());

  has(key: string) {
    return this.keys().has(key);
  }

  add(key: string) {
    this.keys.update((keys) => new Set(keys).add(key));
  }
}

@Component({
  selector: 'app-a2ui-button',
  imports: [ComponentHostComponent, AccessibilityTargetDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      a2uiAccessibilityTarget
      type="button"
      [class]="variant()"
      [class.sent]="sent()"
      [disabled]="sent() || isValid() === false"
      (click)="handleClick()"
    >
      @if (sent()) {
        <span class="material-symbols-outlined" aria-hidden="true">check</span>
      }
      @if (child(); as childKey) {
        <a2ui-v09-component-host [componentKey]="childKey" [surfaceId]="surfaceId()" />
      }
    </button>
  `,
  styles: `
    button {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 8px 14px;
      border-radius: 8px;
      border: 1px solid #d1d5db;
      background: #fff;
      color: #1f2937;
      font: inherit;
      cursor: pointer;
      --a2ui-text-color-text: #1f2937;
    }
    button .material-symbols-outlined {
      font-size: 18px;
    }
    button.primary {
      border: 0;
      background: #4f46e5;
      color: #fff;
      --a2ui-text-color-text: #fff;
    }
    button.borderless {
      border: 0;
      background: none;
      padding: 0;
      color: #4f46e5;
      --a2ui-text-color-text: #4f46e5;
    }
    button:disabled {
      background: #c7d2fe;
      border-color: #c7d2fe;
      color: #fff;
      --a2ui-text-color-text: #fff;
      cursor: default;
    }
    button.sent {
      background: #e5e7eb;
      border-color: #e5e7eb;
      color: #4b5563;
      --a2ui-text-color-text: #4b5563;
    }
  `,
})
export class AppButton extends CatalogComponent<typeof ButtonApi> {
  private readonly sentButtons = inject(SentButtons);
  private readonly key = computed(() => `${this.surfaceId()}/${this.componentId()}`);

  readonly variant = computed(() => this.props().variant?.value() ?? 'default');
  readonly child = computed(() => this.props().child?.value());
  readonly action = computed(() => this.props().action?.value());
  readonly isValid = computed(() => this.props().isValid?.value() ?? true);
  readonly sent = computed(() => this.sentButtons.has(this.key()));

  handleClick() {
    const action = this.action();
    if (this.sent() || typeof action !== 'function') {
      return;
    }
    this.sentButtons.add(this.key());
    (action as () => void)();
  }
}

export const appButtonImplementation = createComponentImplementation(ButtonApi, AppButton);
