import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { z } from 'zod';
import { AngularCatalog, CatalogComponent, createComponentImplementation } from '@a2ui/angular';
import { type ComponentApi } from '@a2ui/web_core';
import { DynamicNumberSchema, DynamicStringSchema } from '@a2ui/web_core/v1_0';

export const SUPPORT_CATALOG_ID = 'https://example.com/catalogs/support/v1/catalog.json';

export const CustomerCardApi = {
  name: 'CustomerCard',
  schema: z.object({
    name: DynamicStringSchema.describe('Contact name'),
    company: DynamicStringSchema.describe('Company name'),
    plan: z.enum(['Trial', 'Team', 'Business']).describe('Current plan'),
    seats: DynamicNumberSchema.describe('Number of paid seats'),
  }),
} satisfies ComponentApi;

@Component({
  selector: 'app-customer-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="avatar">{{ initials() }}</div>
    <div>
      <div class="name">{{ name() }}</div>
      <div class="company">{{ company() }} · {{ seats() }}席</div>
    </div>
    <span class="plan" [attr.data-plan]="plan()">{{ planLabels[plan()] }}</span>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: 40px 1fr auto;
      gap: 12px;
      align-items: center;
      padding: 10px 12px;
      border: 1px solid #e5e7eb;
      border-radius: 10px;
      background: white;
    }
    .avatar {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: #e0e7ff;
      color: #3730a3;
      display: grid;
      place-items: center;
      font-weight: 600;
    }
    .name {
      font-weight: 600;
    }
    .company {
      font-size: 13px;
      color: #6b7280;
    }
    .plan {
      font-size: 12px;
      font-weight: 600;
      padding: 2px 10px;
      border-radius: 999px;
      background: #f3f4f6;
    }
    .plan[data-plan='Trial'] {
      background: #fef3c7;
      color: #92400e;
    }
    .plan[data-plan='Team'] {
      background: #dcfce7;
      color: #166534;
    }
    .plan[data-plan='Business'] {
      background: #e0e7ff;
      color: #3730a3;
    }
  `,
})
export class CustomerCard extends CatalogComponent<typeof CustomerCardApi> {
  readonly name = computed(() => String(this.props().name?.value() ?? ''));
  readonly company = computed(() => String(this.props().company?.value() ?? ''));
  readonly plan = computed(() => this.props().plan?.value() ?? 'Trial');
  readonly seats = computed(() => this.props().seats?.value() ?? 0);
  readonly initials = computed(() => this.name().slice(0, 1));
  protected readonly planLabels = { Trial: 'トライアル', Team: 'チーム', Business: 'ビジネス' };
}

export const supportCatalog = new AngularCatalog(SUPPORT_CATALOG_ID, '1.0', [
  createComponentImplementation(CustomerCardApi, CustomerCard),
]);
