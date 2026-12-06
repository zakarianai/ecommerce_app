import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { PageResponse } from '../../../../core/api/page-response.model';
import { OrderService } from '../../../storefront/data-access/order.service';
import { Order } from '../../../storefront/models/checkout.models';
import { CustomerOrdersPageComponent } from './customer-orders-page.component';

const order: Order = {
  id: 'order-1',
  orderNumber: 'ECO-ORDER-1',
  status: 'PROCESSING',
  shippingAddressId: 'address-1',
  billingAddressId: null,
  subtotal: 10,
  shippingCost: 0,
  tax: 0,
  total: 10,
  currency: 'EUR',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-02T00:00:00Z',
  items: [],
};

const page: PageResponse<Order> = {
  content: [order],
  page: 0,
  size: 10,
  totalElements: 1,
  totalPages: 1,
  last: true,
};

describe('CustomerOrdersPageComponent', () => {
  let orderService: {
    getHistory: ReturnType<typeof vi.fn>;
    getAllHistory: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    orderService = {
      getHistory: vi.fn(() => of(page)),
      getAllHistory: vi.fn(() => of([order])),
    };
    TestBed.configureTestingModule({
      imports: [CustomerOrdersPageComponent],
      providers: [provideRouter([]), { provide: OrderService, useValue: orderService }],
    });
  });

  it('shows backend order status and links to the order detail route', () => {
    const fixture = TestBed.createComponent(CustomerOrdersPageComponent);
    fixture.detectChanges();

    expect(orderService.getHistory).toHaveBeenCalledWith(0, 10);
    expect(fixture.nativeElement.textContent).toContain('En préparation');
    expect(fixture.nativeElement.querySelector('a[href="/account/orders/order-1"]')).not.toBeNull();
  });
});
