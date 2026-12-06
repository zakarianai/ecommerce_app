import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { CartService } from '../../data-access/cart.service';
import { ProductService } from '../../data-access/product.service';
import { Cart } from '../../models/checkout.models';
import { Product } from '../../models/catalog.models';
import { CartPageComponent } from './cart-page.component';

const cart: Cart = {
  id: 'cart-1',
  items: [
    {
      id: 'item-1',
      productId: 'product-1',
      productName: 'Reusable bottle',
      sku: 'ECO-100',
      unitPrice: 10,
      quantity: 2,
      lineTotal: 20,
    },
  ],
  total: 20,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const product: Product = {
  id: 'product-1',
  sku: 'ECO-100',
  name: 'Reusable bottle',
  slug: 'reusable-bottle',
  description: null,
  price: 10,
  stockQuantity: 1,
  active: true,
  categoryId: 'category-1',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('CartPageComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CartPageComponent],
      providers: [
        provideRouter([]),
        { provide: CartService, useValue: { getCart: () => of(cart) } },
        { provide: ProductService, useValue: { getById: () => of(product) } },
      ],
    });
  });

  it('blocks checkout when the current product stock is lower than the cart quantity', () => {
    const fixture = TestBed.createComponent(CartPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Seulement 1 unité(s) sont actuellement disponibles.',
    );
    const checkoutButton = fixture.nativeElement.querySelector(
      '.cart-summary__checkout',
    ) as HTMLButtonElement;
    expect(checkoutButton.disabled).toBe(true);
  });
});
