import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../api/api.config';
import { AuthCredentials, AuthResponse } from './auth.models';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let auth: AuthService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AuthService,
        { provide: API_BASE_URL, useValue: '/api/v1' },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    auth = TestBed.inject(AuthService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('uses the verified login contract and keeps the response in memory', () => {
    const credentials: AuthCredentials = {
      email: 'buyer@example.com',
      password: 'StrongPassword123',
    };
    let returnedEmail = '';

    auth.login(credentials).subscribe((user) => {
      returnedEmail = user.email;
    });

    const request = httpTestingController.expectOne('/api/v1/auth/login');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(credentials);
    request.flush(authResponse('access-one', 'refresh-one'));

    expect(returnedEmail).toBe(credentials.email);
    expect(auth.isAuthenticated()).toBe(true);
    expect(auth.getAccessToken()).toBe('access-one');
  });

  it('registers with the backend DTO without sending the confirmation field', () => {
    const credentials: AuthCredentials = {
      email: 'new-user@example.com',
      password: 'StrongPassword123',
    };

    auth.register(credentials).subscribe();

    const request = httpTestingController.expectOne('/api/v1/auth/register');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(credentials);
    request.flush(authResponse('access-register', 'refresh-register', credentials.email));
    expect(auth.currentUser()?.email).toBe(credentials.email);
  });

  it('uses refresh-token rotation and replaces both in-memory tokens', () => {
    auth.login({ email: 'buyer@example.com', password: 'StrongPassword123' }).subscribe();
    httpTestingController
      .expectOne('/api/v1/auth/login')
      .flush(authResponse('access-one', 'refresh-one'));

    auth.refreshTokens().subscribe();
    const refreshRequest = httpTestingController.expectOne('/api/v1/auth/refresh');
    expect(refreshRequest.request.body).toEqual({ refreshToken: 'refresh-one' });
    refreshRequest.flush(authResponse('access-two', 'refresh-two'));

    expect(auth.getAccessToken()).toBe('access-two');
  });

  it('clears local session after the backend logout request completes', () => {
    auth.login({ email: 'buyer@example.com', password: 'StrongPassword123' }).subscribe();
    httpTestingController
      .expectOne('/api/v1/auth/login')
      .flush(authResponse('access-one', 'refresh-one'));

    auth.logout().subscribe();
    const logoutRequest = httpTestingController.expectOne('/api/v1/auth/logout');
    expect(logoutRequest.request.method).toBe('POST');
    logoutRequest.flush(null);

    expect(auth.isAuthenticated()).toBe(false);
    expect(auth.getAccessToken()).toBeNull();
  });

  it('updates the in-memory user without replacing the session tokens', () => {
    auth.login({ email: 'buyer@example.com', password: 'StrongPassword123' }).subscribe();
    httpTestingController
      .expectOne('/api/v1/auth/login')
      .flush(authResponse('access-one', 'refresh-one'));

    const updatedUser = {
      ...auth.currentUser()!,
      email: 'new@example.com',
      updatedAt: '2026-01-02T00:00:00Z',
    };
    auth.updateCurrentUser(updatedUser);

    expect(auth.currentUser()).toEqual(updatedUser);
    expect(auth.getAccessToken()).toBe('access-one');
  });
});

function authResponse(
  accessToken: string,
  refreshToken: string,
  email = 'buyer@example.com',
): AuthResponse {
  return {
    tokenType: 'Bearer',
    accessToken,
    refreshToken,
    expiresIn: 3600,
    user: {
      id: '2b08bca4-8513-4f13-9092-113c6c47f9e1',
      email,
      enabled: true,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    },
  };
}
