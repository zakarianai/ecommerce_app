import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../../core/api/api.config';
import { ProductQuery, ProductRequest } from '../models/catalog.models';
import { ProductService } from './product.service';

describe('ProductService', () => {
  let service: ProductService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ProductService,
        { provide: API_BASE_URL, useValue: '/api/v1' },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(ProductService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('sends only catalog filters and backend pagination parameters', () => {
    const query: ProductQuery = {
      q: '  bottle  ',
      categoryId: 'category-1',
      minPrice: 5,
      maxPrice: 20,
      page: 2,
      size: 12,
      sort: 'price,desc',
    };

    service.search(query).subscribe();

    const request = httpTestingController.expectOne(
      (candidate) => candidate.url === '/api/v1/products',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('q')).toBe('bottle');
    expect(request.request.params.get('categoryId')).toBe('category-1');
    expect(request.request.params.get('minPrice')).toBe('5');
    expect(request.request.params.get('maxPrice')).toBe('20');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('size')).toBe('12');
    expect(request.request.params.get('sort')).toBe('price,desc');
    request.flush({
      content: [],
      page: 2,
      size: 12,
      totalElements: 0,
      totalPages: 0,
      last: true,
    });
  });

  it('loads product details by the backend UUID route and propagates not-found errors', () => {
    const productId = 'c70bfe8c-774a-4f4f-9f8d-4c613b74ac95';
    let failed = false;

    service.getById(productId).subscribe({ error: () => (failed = true) });

    const request = httpTestingController.expectOne(`/api/v1/products/${productId}`);
    expect(request.request.method).toBe('GET');
    request.flush(
      { status: 404, error: 'Not Found', message: 'Product not found' },
      { status: 404, statusText: 'Not Found' },
    );

    expect(failed).toBe(true);
  });

  it('creates, updates and deletes products using the documented CRUD routes', () => {
    const productId = 'c70bfe8c-774a-4f4f-9f8d-4c613b74ac95';
    const payload: ProductRequest = {
      sku: 'ECO-100',
      name: 'Reusable bottle',
      slug: 'reusable-bottle',
      description: null,
      price: 19.9,
      stockQuantity: 3,
      active: true,
      categoryId: '4f424b3d-5e4d-40ac-9fbc-9c2f38319f1e',
    };

    service.create(payload).subscribe();
    const createRequest = httpTestingController.expectOne('/api/v1/products');
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual(payload);
    createRequest.flush({ ...payload, id: productId, createdAt: '', updatedAt: '' });

    service.update(productId, payload).subscribe();
    const updateRequest = httpTestingController.expectOne(`/api/v1/products/${productId}`);
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual(payload);
    updateRequest.flush({ ...payload, id: productId, createdAt: '', updatedAt: '' });

    service.delete(productId).subscribe();
    const deleteRequest = httpTestingController.expectOne(`/api/v1/products/${productId}`);
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush(null);
  });
});
