import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../../core/api/api.config';
import { CartService } from './cart.service';

describe('CartService', () => {
  let service: CartService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        CartService,
        { provide: API_BASE_URL, useValue: '/api/v1' },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(CartService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('loads the authenticated cart from the backend', () => {
    service.getCart().subscribe();
    const request = httpTestingController.expectOne('/api/v1/cart');
    expect(request.request.method).toBe('GET');
    request.flush({ id: 'cart-1', items: [], total: 0 });
  });

  it('adds an item with the backend request shape', () => {
    service.addItem('product-1', 2).subscribe();
    const request = httpTestingController.expectOne('/api/v1/cart/items');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ productId: 'product-1', quantity: 2 });
    request.flush({ id: 'cart-1', items: [], total: 0 });
  });

  it('updates, removes and clears items through the documented routes', () => {
    service.updateItem('item-1', 3).subscribe();
    const update = httpTestingController.expectOne('/api/v1/cart/items/item-1');
    expect(update.request.method).toBe('PUT');
    expect(update.request.body).toEqual({ quantity: 3 });
    update.flush({ id: 'cart-1', items: [], total: 0 });

    service.removeItem('item-1').subscribe();
    const remove = httpTestingController.expectOne('/api/v1/cart/items/item-1');
    expect(remove.request.method).toBe('DELETE');
    remove.flush({ id: 'cart-1', items: [], total: 0 });

    service.clearCart().subscribe();
    const clear = httpTestingController.expectOne('/api/v1/cart/items');
    expect(clear.request.method).toBe('DELETE');
    clear.flush({ id: 'cart-1', items: [], total: 0 });
  });
});
