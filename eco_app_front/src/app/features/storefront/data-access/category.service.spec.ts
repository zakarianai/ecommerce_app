import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../../core/api/api.config';
import { CategoryRequest } from '../models/catalog.models';
import { CategoryService } from './category.service';

describe('CategoryService', () => {
  let service: CategoryService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        CategoryService,
        { provide: API_BASE_URL, useValue: '/api/v1' },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(CategoryService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('loads all category pages using the backend page shape', () => {
    let categoryCount = 0;
    service.getAll().subscribe((categories) => (categoryCount = categories.length));

    const firstPage = httpTestingController.expectOne(
      (request) => request.url === '/api/v1/categories' && request.params.get('page') === '0',
    );
    expect(firstPage.request.params.get('size')).toBe('100');
    expect(firstPage.request.params.get('sort')).toBe('name,asc');
    firstPage.flush({
      content: [
        {
          id: 'category-1',
          name: 'Accessories',
          slug: 'accessories',
          description: null,
          createdAt: '',
          updatedAt: '',
        },
      ],
      page: 0,
      size: 100,
      totalElements: 101,
      totalPages: 2,
      last: false,
    });

    const secondPage = httpTestingController.expectOne(
      (request) => request.url === '/api/v1/categories' && request.params.get('page') === '1',
    );
    secondPage.flush({
      content: [
        {
          id: 'category-101',
          name: 'Wearables',
          slug: 'wearables',
          description: null,
          createdAt: '',
          updatedAt: '',
        },
      ],
      page: 1,
      size: 100,
      totalElements: 101,
      totalPages: 2,
      last: true,
    });

    expect(categoryCount).toBe(2);
  });

  it('creates, updates and deletes categories using the documented CRUD routes', () => {
    const categoryId = '4f424b3d-5e4d-40ac-9fbc-9c2f38319f1e';
    const payload: CategoryRequest = {
      name: 'Accessories',
      slug: 'accessories',
      description: null,
    };

    service.create(payload).subscribe();
    const createRequest = httpTestingController.expectOne('/api/v1/categories');
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual(payload);
    createRequest.flush({ ...payload, id: categoryId, createdAt: '', updatedAt: '' });

    service.update(categoryId, payload).subscribe();
    const updateRequest = httpTestingController.expectOne(`/api/v1/categories/${categoryId}`);
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual(payload);
    updateRequest.flush({ ...payload, id: categoryId, createdAt: '', updatedAt: '' });

    service.delete(categoryId).subscribe();
    const deleteRequest = httpTestingController.expectOne(`/api/v1/categories/${categoryId}`);
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush(null);
  });
});
