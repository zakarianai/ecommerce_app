import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AddressService } from '../../data-access/address.service';
import { CartService } from '../../data-access/cart.service';
import { ProductService } from '../../data-access/product.service';
import { Address, Cart } from '../../models/checkout.models';
import { Product } from '../../models/catalog.models';
import { CheckoutPageComponent } from './checkout-page.component';

const cart: Cart = {
  id: 'cart-1',
  items: [
    {
      id: 'item-1',
      productId: 'product-1',
      productName: 'Reusable bottle',
      sku: 'ECO-100',
      unitPrice: 10,
      quantity: 1,
      lineTotal: 10,
    },
  ],
  total: 10,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const address: Address = {
  id: 'address-1',
  label: 'Home',
  recipientName: 'Test Buyer',
  phoneNumber: null,
  addressLine1: '1 rue de Test',
  addressLine2: null,
  city: 'Paris',
  region: null,
  postalCode: '75001',
  countryCode: 'FR',
  defaultAddress: true,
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
  stockQuantity: 3,
  active: true,
  categoryId: 'category-1',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('CheckoutPageComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CheckoutPageComponent],
      providers: [
        provideRouter([]),
        { provide: CartService, useValue: { getCart: () => of(cart) } },
        { provide: AddressService, useValue: { getAddresses: () => of([address]) } },
        { provide: ProductService, useValue: { getById: () => of(product) } },
      ],
    });
  });

  it('ends at an explicit unavailable payment step without creating an order', () => {
    const fixture = TestBed.createComponent(CheckoutPageComponent);
    fixture.detectChanges();

    const continueButton = (): HTMLButtonElement =>
      fixture.nativeElement.querySelector('.checkout-actions button:last-child');

    continueButton().click();
    fixture.detectChanges();
    continueButton().click();
    fixture.detectChanges();
    continueButton().click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Paiement indisponible');
    expect(fixture.nativeElement.textContent).toContain('aucune commande n’a été créée');
    expect(fixture.nativeElement.querySelector('button[type="submit"]')).toBeNull();
  });

  it('enforces backend address field length constraints', () => {
    const fixture = TestBed.createComponent(CheckoutPageComponent);
    fixture.detectChanges();

    const recipientName = fixture.componentInstance.addressForm.controls.recipientName;
    recipientName.setValue('x'.repeat(161));
    expect(recipientName.hasError('maxlength')).toBe(true);

    const addressLine1 = fixture.componentInstance.addressForm.controls.addressLine1;
    addressLine1.setValue('x'.repeat(255));
    expect(addressLine1.hasError('maxlength')).toBe(false);
    addressLine1.setValue('x'.repeat(256));
    expect(addressLine1.hasError('maxlength')).toBe(true);
  });
});
