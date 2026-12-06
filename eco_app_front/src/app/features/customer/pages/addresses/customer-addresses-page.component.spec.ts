import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AddressService } from '../../../storefront/data-access/address.service';
import { Address } from '../../../storefront/models/checkout.models';
import { CustomerAddressesPageComponent } from './customer-addresses-page.component';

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

describe('CustomerAddressesPageComponent', () => {
  let addressService: {
    getAddresses: ReturnType<typeof vi.fn>;
    createAddress: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    addressService = {
      getAddresses: vi.fn(() => of([])),
      createAddress: vi.fn((request) => of({ ...address, countryCode: request.countryCode })),
    };
    TestBed.configureTestingModule({
      imports: [CustomerAddressesPageComponent],
      providers: [{ provide: AddressService, useValue: addressService }],
    });
  });

  it('sends a validated address to the real address endpoint with normalized ISO country code', () => {
    const fixture = TestBed.createComponent(CustomerAddressesPageComponent);
    fixture.detectChanges();
    fixture.componentInstance.form.setValue({
      label: 'Home',
      recipientName: 'Test Buyer',
      phoneNumber: '',
      addressLine1: '1 rue de Test',
      addressLine2: '',
      city: 'Paris',
      region: '',
      postalCode: '75001',
      countryCode: 'fr',
      defaultAddress: true,
    });
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    expect(addressService.createAddress).toHaveBeenCalledWith({
      label: 'Home',
      recipientName: 'Test Buyer',
      phoneNumber: '',
      addressLine1: '1 rue de Test',
      addressLine2: '',
      city: 'Paris',
      region: '',
      postalCode: '75001',
      countryCode: 'FR',
      defaultAddress: true,
    });
    expect(fixture.nativeElement.textContent).toContain('Adresse ajoutée à votre compte.');
  });
});
