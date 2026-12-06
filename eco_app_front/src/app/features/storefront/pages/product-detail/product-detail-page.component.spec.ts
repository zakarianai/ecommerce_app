import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ProductService } from '../../data-access/product.service';
import { CartService } from '../../data-access/cart.service';
import { AuthService } from '../../../../core/auth/auth.service';
import { Product } from '../../models/catalog.models';
import { ProductDetailPageComponent } from './product-detail-page.component';

const product: Product = {
  id: 'c70bfe8c-774a-4f4f-9f8d-4c613b74ac95',
  sku: 'ECO-100',
  name: 'Reusable bottle',
  slug: 'reusable-bottle',
  description: 'A reusable bottle.',
  price: 19.9,
  stockQuantity: 3,
  active: true,
  categoryId: '4f424b3d-5e4d-40ac-9fbc-9c2f38319f1e',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('ProductDetailPageComponent', () => {
  let productService: { getById: ReturnType<typeof vi.fn> };
  let cartService: { addItem: ReturnType<typeof vi.fn> };
  let authService: {
    hasSession: ReturnType<typeof vi.fn>;
    isAuthenticated: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    productService = { getById: vi.fn((_id: string) => of(product)) };
    cartService = { addItem: vi.fn(() => of({})) };
    authService = {
      hasSession: vi.fn(() => false),
      isAuthenticated: vi.fn(() => false),
    };
    TestBed.configureTestingModule({
      imports: [ProductDetailPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ id: product.id })) },
        },
        { provide: ProductService, useValue: productService },
        { provide: CartService, useValue: cartService },
        { provide: AuthService, useValue: authService },
      ],
    });
  });

  it('renders the product fields returned by the detail endpoint', () => {
    const fixture = TestBed.createComponent(ProductDetailPageComponent);
    fixture.detectChanges();

    expect(productService.getById).toHaveBeenCalledWith(product.id);
    expect(fixture.nativeElement.textContent).toContain(product.name);
    expect(fixture.nativeElement.textContent).toContain('3 unités disponibles');
    expect(fixture.nativeElement.textContent).toContain('Les avis ne sont pas encore disponibles');
  });

  it('requires a session before adding a product to the basket', () => {
    const fixture = TestBed.createComponent(ProductDetailPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.product-detail__login')).not.toBeNull();
    expect(cartService.addItem).not.toHaveBeenCalled();
  });

  it('sends the selected quantity to the backend cart and surfaces stock conflicts', () => {
    authService.hasSession.mockReturnValue(true);
    authService.isAuthenticated.mockReturnValue(true);
    cartService.addItem.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { message: 'Not enough stock' },
          }),
      ),
    );
    const fixture = TestBed.createComponent(ProductDetailPageComponent);
    fixture.detectChanges();

    const addButton = fixture.nativeElement.querySelector(
      '.product-detail__purchase .button',
    ) as HTMLButtonElement;
    addButton.click();
    fixture.detectChanges();

    expect(cartService.addItem).toHaveBeenCalledWith(product.id, 1);
    expect(fixture.nativeElement.textContent).toContain('Not enough stock');
  });

  it('shows a not-found state for a backend 404 response', () => {
    productService.getById.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 404, statusText: 'Not Found' })),
    );
    const fixture = TestBed.createComponent(ProductDetailPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Produit introuvable');
  });
});
