import { Category, Product } from '../features/storefront/models/catalog.models';

export interface DemoAdminSummary {
  activeProductCount: number;
  categoryCount: number;
}

export function createDemoAdminSummary(
  products: readonly Product[],
  categories: readonly Category[],
): DemoAdminSummary {
  return {
    activeProductCount: products.filter((product) => product.active).length,
    categoryCount: categories.length,
  };
}
