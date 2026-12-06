import { Cart } from '../features/storefront/models/checkout.models';
import { MOCK_PRODUCTS } from './mock-products';

const items = MOCK_PRODUCTS.slice(0, 3).map((product, index) => {
  const quantity = index === 1 ? 2 : 1;
  return {
    id: `demo-cart-item-${index + 1}`,
    productId: product.id,
    productName: product.name,
    sku: product.sku,
    unitPrice: product.price,
    quantity,
    lineTotal: Number((product.price * quantity).toFixed(2)),
  };
});

export const MOCK_CART: Cart = {
  id: 'demo-cart',
  items,
  total: Number(items.reduce((total, item) => total + item.lineTotal, 0).toFixed(2)),
  createdAt: '2026-11-20T10:00:00.000Z',
  updatedAt: '2026-11-20T10:00:00.000Z',
};
