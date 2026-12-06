import { Product } from '../features/storefront/models/catalog.models';
import { MOCK_PRODUCTS } from './mock-products';

const categoryImages: Record<string, readonly string[]> = {
  'demo-category-reuse': ['/demo/products/reuse.svg', '/demo/products/care.svg'],
  'demo-category-home': ['/demo/products/home.svg'],
  'demo-category-accessories': ['/demo/products/accessories.svg'],
  'demo-category-office': ['/demo/products/office.svg'],
  'demo-category-outdoor': ['/demo/products/outdoor.svg', '/demo/products/reuse.svg'],
  'demo-category-care': ['/demo/products/care.svg'],
};

export function getDemoProductImages(product: Product): readonly string[] {
  return categoryImages[product.categoryId] ?? ['/demo/products/accessories.svg'];
}

export function getDemoProductImageForId(productId: string): string | null {
  const product = MOCK_PRODUCTS.find((item) => item.id === productId);
  return product ? (getDemoProductImages(product)[0] ?? null) : null;
}
