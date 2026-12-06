import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../../core/api/api.config';
import { AddressService } from './address.service';

describe('AddressService', () => {
  let service: AddressService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AddressService,
        { provide: API_BASE_URL, useValue: '/api/v1' },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(AddressService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('lists the current user addresses', () => {
    service.getAddresses().subscribe();
    const request = httpTestingController.expectOne('/api/v1/users/me/addresses');
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });

  it('creates an address using the real request contract', () => {
    const payload = {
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
    };

    service.createAddress(payload).subscribe();
    const request = httpTestingController.expectOne('/api/v1/users/me/addresses');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payload);
    request.flush({ id: 'address-1', ...payload });
  });
});
