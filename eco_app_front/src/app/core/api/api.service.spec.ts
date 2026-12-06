import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiService } from './api.service';
import { API_BASE_URL } from './api.config';

describe('ApiService', () => {
  let api: ApiService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ApiService,
        { provide: API_BASE_URL, useValue: '/api/v1/' },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    api = TestBed.inject(ApiService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('uses the configured API base URL without requiring an endpoint contract', () => {
    api.get<unknown>('/').subscribe();

    const request = httpTestingController.expectOne('/api/v1');
    expect(request.request.method).toBe('GET');
    request.flush({});
  });
});
