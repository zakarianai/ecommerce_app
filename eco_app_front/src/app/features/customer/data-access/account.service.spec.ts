import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../../core/api/api.config';
import { AccountService } from './account.service';

describe('AccountService', () => {
  let service: AccountService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AccountService,
        { provide: API_BASE_URL, useValue: '/api/v1' },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(AccountService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('reads the authenticated profile from the backend', () => {
    service.getProfile().subscribe();
    const request = httpTestingController.expectOne('/api/v1/users/me');
    expect(request.request.method).toBe('GET');
    request.flush({
      id: 'user-1',
      email: 'buyer@example.com',
      enabled: true,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    });
  });

  it('updates only the email field accepted by UserUpdateDTO', () => {
    service.updateProfile({ email: 'new@example.com' }).subscribe();
    const request = httpTestingController.expectOne('/api/v1/users/me');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ email: 'new@example.com' });
    request.flush({
      id: 'user-1',
      email: 'new@example.com',
      enabled: true,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-02T00:00:00Z',
    });
  });
});
