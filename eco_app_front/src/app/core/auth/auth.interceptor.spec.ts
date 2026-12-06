import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, provideRouter, Router } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';
import { ApiService } from '../api/api.service';
import { API_BASE_URL } from '../api/api.config';
import { AuthResponse, AuthUser } from './auth.models';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';

@Component({ standalone: true, template: '' })
class TestPageComponent {}

describe('authInterceptor', () => {
  let api: ApiService;
  let auth: AuthService;
  let router: Router;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', component: TestPageComponent },
          { path: 'forbidden', component: TestPageComponent },
        ]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '/api/v1' },
      ],
    });
    api = TestBed.inject(ApiService);
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('attaches a bearer token, rotates it after 401, and retries once', () => {
    establishSession();
    let response: AuthUser | undefined;

    api.get<AuthUser>('auth/me').subscribe((user) => {
      response = user;
    });

    const firstRequest = httpTestingController.expectOne('/api/v1/auth/me');
    expect(firstRequest.request.headers.get('Authorization')).toBe('Bearer access-one');
    firstRequest.flush(
      { status: 401, error: 'Unauthorized', message: 'Invalid bearer token' },
      { status: 401, statusText: 'Unauthorized' },
    );

    const refreshRequest = httpTestingController.expectOne('/api/v1/auth/refresh');
    expect(refreshRequest.request.body).toEqual({ refreshToken: 'refresh-one' });
    expect(refreshRequest.request.headers.has('Authorization')).toBe(false);
    refreshRequest.flush(authResponse('access-two', 'refresh-two'));

    const retriedRequest = httpTestingController.expectOne('/api/v1/auth/me');
    expect(retriedRequest.request.headers.get('Authorization')).toBe('Bearer access-two');
    retriedRequest.flush(authResponse('unused', 'unused').user);

    expect(response?.email).toBe('buyer@example.com');
    expect(auth.getAccessToken()).toBe('access-two');
  });

  it('shares a single refresh request for concurrent 401 responses', () => {
    establishSession();
    api.get<AuthUser>('auth/me').subscribe();
    api.get<AuthUser>('auth/me').subscribe();

    const protectedRequests = httpTestingController.match('/api/v1/auth/me');
    expect(protectedRequests).toHaveLength(2);
    for (const request of protectedRequests) {
      request.flush(
        { status: 401, error: 'Unauthorized', message: 'Invalid bearer token' },
        { status: 401, statusText: 'Unauthorized' },
      );
    }

    const refreshRequest = httpTestingController.expectOne('/api/v1/auth/refresh');
    refreshRequest.flush(authResponse('access-two', 'refresh-two'));

    const retriedRequests = httpTestingController.match('/api/v1/auth/me');
    expect(retriedRequests).toHaveLength(2);
    for (const request of retriedRequests) {
      expect(request.request.headers.get('Authorization')).toBe('Bearer access-two');
      request.flush(authResponse('unused', 'unused').user);
    }
  });

  it('preserves the session after 403 and routes to the access-denied page', async () => {
    establishSession();
    api.get<AuthUser>('auth/me').subscribe({ error: () => undefined });
    const navigation = firstValueFrom(
      router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd)),
    );

    const request = httpTestingController.expectOne('/api/v1/auth/me');
    expect(request.request.headers.get('Authorization')).toBe('Bearer access-one');
    request.flush(
      { status: 403, error: 'Forbidden', message: 'Access is denied' },
      { status: 403, statusText: 'Forbidden' },
    );
    await navigation;

    expect(auth.isAuthenticated()).toBe(true);
    expect(router.url).toBe('/forbidden');
  });

  it('clears the session and redirects to login when refresh is rejected after a 401', async () => {
    establishSession();
    api.get<AuthUser>('auth/me').subscribe({ error: () => undefined });
    const navigation = firstValueFrom(
      router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd)),
    );
    httpTestingController
      .expectOne('/api/v1/auth/me')
      .flush(
        { status: 401, error: 'Unauthorized', message: 'Invalid bearer token' },
        { status: 401, statusText: 'Unauthorized' },
      );

    httpTestingController
      .expectOne('/api/v1/auth/refresh')
      .flush(
        { status: 401, error: 'Unauthorized', message: 'Invalid refresh token' },
        { status: 401, statusText: 'Unauthorized' },
      );

    await navigation;
    expect(auth.isAuthenticated()).toBe(false);
    expect(auth.getAccessToken()).toBeNull();
    expect(router.url).toContain('/login');
  });

  it('sends the bearer token to logout and clears the local session', () => {
    establishSession();
    auth.logout().subscribe();

    const request = httpTestingController.expectOne('/api/v1/auth/logout');
    expect(request.request.headers.get('Authorization')).toBe('Bearer access-one');
    request.flush(null);

    expect(auth.isAuthenticated()).toBe(false);
  });

  function establishSession(): void {
    auth.login({ email: 'buyer@example.com', password: 'StrongPassword123' }).subscribe();
    httpTestingController
      .expectOne('/api/v1/auth/login')
      .flush(authResponse('access-one', 'refresh-one'));
  }
});

function authResponse(accessToken: string, refreshToken: string): AuthResponse {
  return {
    tokenType: 'Bearer',
    accessToken,
    refreshToken,
    expiresIn: 3600,
    user: {
      id: '2b08bca4-8513-4f13-9092-113c6c47f9e1',
      email: 'buyer@example.com',
      enabled: true,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    },
  };
}
