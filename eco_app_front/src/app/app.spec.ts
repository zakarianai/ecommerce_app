import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { API_BASE_URL } from './core/api/api.config';
import { AuthResponse } from './core/auth/auth.models';
import { AuthService } from './core/auth/auth.service';
import { authInterceptor } from './core/auth/auth.interceptor';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  let router: Router;
  let auth: AuthService;
  let httpTestingController: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter(routes, withComponentInputBinding()),
        { provide: API_BASE_URL, useValue: '/api/v1' },
      ],
    }).compileComponents();
    router = TestBed.inject(Router);
    auth = TestBed.inject(AuthService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('renders the structural storefront home page', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await router.navigateByUrl('/');
    fixture.detectChanges();
    flushStorefrontRequests();
    await fixture.whenStable();
    expect(
      (fixture.nativeElement as HTMLElement)
        .querySelector('#home-title')
        ?.getAttribute('aria-label'),
    ).toBe('ECO APP');
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.skip-link')?.getAttribute('href'),
    ).toBe('#main-content');
    expect((fixture.nativeElement as HTMLElement).querySelector('#main-content')).not.toBeNull();
  });

  it('loads the administration layout and dashboard counts from the backend', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    await router.navigateByUrl('/admin/dashboard');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(router.url).toContain('/login');
    establishSession();
    await router.navigateByUrl('/admin/dashboard');
    fixture.detectChanges();
    await fixture.whenStable();

    const productCountRequest = httpTestingController.expectOne(
      (request) =>
        request.url === '/api/v1/products' &&
        request.params.get('page') === '0' &&
        request.params.get('size') === '1',
    );
    const categoryCountRequest = httpTestingController.expectOne(
      (request) =>
        request.url === '/api/v1/categories' &&
        request.params.get('page') === '0' &&
        request.params.get('size') === '1',
    );
    productCountRequest.flush({
      content: [],
      page: 0,
      size: 1,
      totalElements: 7,
      totalPages: 7,
      last: false,
    });
    categoryCountRequest.flush({
      content: [],
      page: 0,
      size: 1,
      totalElements: 3,
      totalPages: 3,
      last: false,
    });
    fixture.detectChanges();
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Administration');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Tableau de bord');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Produits actifs');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Catégories');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('7');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('3');
  });

  it('explains unavailable admin APIs instead of presenting placeholder data', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    establishSession();
    await router.navigateByUrl('/admin/orders');
    fixture.detectChanges();
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Aucune liste ni aucun détail de commande administrateur',
    );
    expect(httpTestingController.match('/api/v1/orders')).toHaveLength(0);
  });

  it('protects the vendor workspace and explains missing seller APIs', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    await router.navigateByUrl('/vendor/dashboard');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(router.url).toContain('/login');
    establishSession();
    await router.navigateByUrl('/vendor/dashboard');
    fixture.detectChanges();
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Espace vendeur');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Aucune statistique vendeur disponible',
    );

    await router.navigateByUrl('/vendor/products');
    fixture.detectChanges();
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'les créations/modifications/suppressions catalogue sont réservées à ADMIN',
    );
    expect(
      httpTestingController.match((request) => request.url.startsWith('/api/v1/vendor')),
    ).toHaveLength(0);
    expect(
      httpTestingController.match(
        (request) => request.url === '/api/v1/products' || request.url.startsWith('/api/v1/orders'),
      ),
    ).toHaveLength(0);
  });

  it('protects customer routes and loads the authenticated dashboard contracts', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    await router.navigateByUrl('/account/profile');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(router.url).toContain('/login');

    establishSession();
    await router.navigateByUrl('/account');
    fixture.detectChanges();
    await fixture.whenStable();

    const profileRequest = httpTestingController.expectOne('/api/v1/users/me');
    const addressesRequest = httpTestingController.expectOne('/api/v1/users/me/addresses');
    const ordersRequest = httpTestingController.expectOne(
      (request) => request.url === '/api/v1/orders' && request.params.get('size') === '5',
    );
    for (const request of [profileRequest, addressesRequest, ordersRequest]) {
      expect(request.request.headers.get('Authorization')).toBe('Bearer access-one');
    }

    profileRequest.flush({
      id: '2b08bca4-8513-4f13-9092-113c6c47f9e1',
      email: 'buyer@example.com',
      enabled: true,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    });
    addressesRequest.flush([]);
    ordersRequest.flush({
      content: [],
      page: 0,
      size: 5,
      totalElements: 0,
      totalPages: 0,
      last: true,
    });
    fixture.detectChanges();
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Vue d’ensemble');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('buyer@example.com');
  });

  function establishSession(): void {
    auth.login({ email: 'buyer@example.com', password: 'StrongPassword123' }).subscribe();
    httpTestingController.expectOne('/api/v1/auth/login').flush({
      tokenType: 'Bearer',
      accessToken: 'access-one',
      refreshToken: 'refresh-one',
      expiresIn: 3600,
      user: {
        id: '2b08bca4-8513-4f13-9092-113c6c47f9e1',
        email: 'buyer@example.com',
        enabled: true,
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      },
    } satisfies AuthResponse);
  }

  function flushStorefrontRequests(): void {
    httpTestingController
      .expectOne(
        (request) => request.url === '/api/v1/categories' && request.params.get('page') === '0',
      )
      .flush({
        content: [],
        page: 0,
        size: 100,
        totalElements: 0,
        totalPages: 0,
        last: true,
      });
    httpTestingController
      .expectOne(
        (request) =>
          request.url === '/api/v1/products' &&
          request.params.get('page') === '0' &&
          request.params.get('size') === '4',
      )
      .flush({
        content: [],
        page: 0,
        size: 4,
        totalElements: 0,
        totalPages: 0,
        last: true,
      });
  }
});
