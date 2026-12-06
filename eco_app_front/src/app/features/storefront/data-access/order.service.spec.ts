import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../../core/api/api.config';
import { OrderService } from './order.service';

describe('OrderService', () => {
  let service: OrderService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        OrderService,
        { provide: API_BASE_URL, useValue: '/api/v1' },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(OrderService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('retrieves an order by its backend ID without inventing a payment request', () => {
    const orderId = 'c70bfe8c-774a-4f4f-9f8d-4c613b74ac95';
    service.getById(orderId).subscribe();

    const request = httpTestingController.expectOne(`/api/v1/orders/${orderId}`);
    expect(request.request.method).toBe('GET');
    request.flush({ id: orderId, status: 'PENDING', items: [] });
  });

  it('loads the signed-in user order history using Spring pagination parameters', () => {
    service.getHistory(1, 10).subscribe();
    const request = httpTestingController.expectOne(
      (candidate) => candidate.url === '/api/v1/orders',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('page')).toBe('1');
    expect(request.request.params.get('size')).toBe('10');
    expect(request.request.params.get('sort')).toBe('createdAt,desc');
    request.flush({
      content: [],
      page: 1,
      size: 10,
      totalElements: 0,
      totalPages: 0,
      last: true,
    });
  });

  it('collects all pages of the signed-in user order history for export', () => {
    const orders: unknown[] = [];
    service.getAllHistory(2).subscribe((result) => orders.push(...result));

    const firstPage = httpTestingController.expectOne(
      (candidate) =>
        candidate.url === '/api/v1/orders' &&
        candidate.params.get('page') === '0' &&
        candidate.params.get('size') === '2',
    );
    firstPage.flush({
      content: [{ id: 'order-1' }, { id: 'order-2' }],
      page: 0,
      size: 2,
      totalElements: 3,
      totalPages: 2,
      last: false,
    });

    const lastPage = httpTestingController.expectOne(
      (candidate) =>
        candidate.url === '/api/v1/orders' &&
        candidate.params.get('page') === '1' &&
        candidate.params.get('size') === '2',
    );
    lastPage.flush({
      content: [{ id: 'order-3' }],
      page: 1,
      size: 2,
      totalElements: 3,
      totalPages: 2,
      last: true,
    });

    expect(orders).toEqual([{ id: 'order-1' }, { id: 'order-2' }, { id: 'order-3' }]);
  });
});
