import { z } from 'zod';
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
