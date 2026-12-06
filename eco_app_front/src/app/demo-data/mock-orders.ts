import { Order } from '../features/storefront/models/checkout.models';
import { MOCK_PRODUCTS } from './mock-products';

function item(productIndex: number, quantity: number) {
  const product = MOCK_PRODUCTS[productIndex];
  if (!product) {
    throw new Error(`Missing demo product at index ${productIndex}.`);
  }
  return {
    id: `demo-order-item-${productIndex + 1}`,
    productId: product.id,
    productName: product.name,
    sku: product.sku,
    unitPrice: product.price,
    quantity,
    lineTotal: Number((product.price * quantity).toFixed(2)),
  };
}

function order(
  id: string,
  orderNumber: string,
  status: Order['status'],
  createdAt: string,
  orderItems: Order['items'],
): Order {
  const subtotal = Number(orderItems.reduce((sum, line) => sum + line.lineTotal, 0).toFixed(2));
  const shippingCost = subtotal >= 50 ? 0 : 4.9;
  const tax = Number((subtotal * 0.2).toFixed(2));

  return {
    id,
    orderNumber,
    status,
    shippingAddressId: 'demo-address-home',
    billingAddressId: 'demo-address-home',
    subtotal,
    shippingCost,
    tax,
    total: Number((subtotal + shippingCost + tax).toFixed(2)),
    currency: 'EUR',
    createdAt,
    updatedAt: createdAt,
    items: orderItems,
  };
}

export const MOCK_ORDERS: Order[] = [
  order('demo-order-01', 'DEMO-2026-001', 'DELIVERED', '2026-11-18T09:30:00.000Z', [
    item(0, 1),
    item(18, 2),
  ]),
  order('demo-order-02', 'DEMO-2026-002', 'PROCESSING', '2026-11-25T14:10:00.000Z', [item(6, 1)]),
  order('demo-order-03', 'DEMO-2026-003', 'PENDING', '2026-12-01T11:45:00.000Z', [
    item(12, 1),
    item(20, 2),
  ]),
];
