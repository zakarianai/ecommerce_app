import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/api/api.service';
import { DEMO_MODE_ENABLED } from '../../../core/demo/demo-mode.token';
import { DemoDataService } from '../../../demo-data/demo-data.service';
import { Address, AddressRequest } from '../models/checkout.models';

@Injectable({ providedIn: 'root' })
export class AddressService {
  private readonly api = inject(ApiService);
  private readonly demoMode = inject(DEMO_MODE_ENABLED);
  private readonly demoData = inject(DemoDataService);

  getAddresses(): Observable<Address[]> {
    if (this.demoMode) {
      return this.demoData.getAddresses();
    }
    return this.api.get<Address[]>('users/me/addresses');
  }

  createAddress(request: AddressRequest): Observable<Address> {
    if (this.demoMode) {
      return this.demoData.createAddress(request);
    }
    return this.api.post<Address, AddressRequest>('users/me/addresses', request);
  }
}
