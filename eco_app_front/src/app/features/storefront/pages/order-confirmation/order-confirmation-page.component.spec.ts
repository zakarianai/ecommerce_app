import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { OrderService } from '../../data-access/order.service';
import { Order } from '../../models/checkout.models';
import { OrderConfirmationPageComponent } from './order-confirmation-page.component';

const order: Order = {
  id: 'order-1',
  orderNumber: 'ECO-2026-001',
  status: 'PENDING',
  shippingAddressId: 'address-1',
  billingAddressId: null,
  subtotal: 10,
  shippingCost: 0,
  tax: 0,
  total: 10,
  currency: 'EUR',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  items: [
    {
      id: 'order-item-1',
      productId: 'product-1',
      productName: 'Reusable bottle',
      sku: 'ECO-100',
      unitPrice: 10,
      quantity: 1,
      lineTotal: 10,
    },
  ],
};

describe('OrderConfirmationPageComponent', () => {
  let orderService: { getById: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    orderService = { getById: vi.fn(() => of(order)) };
    TestBed.configureTestingModule({
      imports: [OrderConfirmationPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ id: order.id })) },
        },
        { provide: OrderService, useValue: orderService },
      ],
    });
  });

  it('displays the backend status without claiming a pending order is complete', () => {
    const fixture = TestBed.createComponent(OrderConfirmationPageComponent);
    fixture.detectChanges();

    expect(orderService.getById).toHaveBeenCalledWith(order.id);
    expect(fixture.nativeElement.textContent).toContain(order.orderNumber);
    expect(fixture.nativeElement.textContent).toContain('Commande en attente');
    expect(fixture.nativeElement.textContent).toContain('ne confirme pas un paiement');
    expect(fixture.nativeElement.textContent).not.toContain('Paiement réussi');
  });
});
