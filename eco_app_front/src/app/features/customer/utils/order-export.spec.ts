import { Order } from '../../storefront/models/checkout.models';
import { ordersToCsv } from './order-export';

const order: Order = {
  id: 'order-1',
  orderNumber: 'ECO-ORDER-1',
  status: 'PROCESSING',
  shippingAddressId: 'address-1',
  billingAddressId: null,
  subtotal: 10,
  shippingCost: 2,
  tax: 1,
  total: 13,
  currency: 'EUR',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-02T00:00:00Z',
  items: [],
};

describe('ordersToCsv', () => {
  it('exports server-provided order fields with a UTF-8 BOM and CSV escaping', () => {
    const csv = ordersToCsv([{ ...order, orderNumber: 'Order "1"' }]);

    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('"Order ""1"""');
    expect(csv).toContain('"2026-01-01T00:00:00Z"');
    expect(csv).toContain('"13"');
  });

  it('neutralizes values that spreadsheet software could interpret as formulas', () => {
    const csv = ordersToCsv([{ ...order, orderNumber: '=SUM(1,1)' }]);

    expect(csv).toContain('"\'=SUM(1,1)"');
  });

  it('keeps negative server-provided amounts numeric', () => {
    const csv = ordersToCsv([{ ...order, total: -13 }]);

    expect(csv).toContain(';"-13";"0"');
  });
});
