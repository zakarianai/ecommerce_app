import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApiService } from '../../../core/api/api.service';
import { DEMO_MODE_ENABLED } from '../../../core/demo/demo-mode.token';
import { AuthUser } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { DemoDataService } from '../../../demo-data/demo-data.service';

export interface UpdateProfileRequest {
  email: string;
}

@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly api = inject(ApiService);
  private readonly demoMode = inject(DEMO_MODE_ENABLED);
  private readonly demoData = inject(DemoDataService);
  private readonly auth = inject(AuthService);

  getProfile(): Observable<AuthUser> {
    if (this.demoMode) {
      return this.demoData.getProfile();
    }
    return this.api.get<AuthUser>('users/me');
  }

  updateProfile(request: UpdateProfileRequest): Observable<AuthUser> {
    if (this.demoMode) {
      return this.demoData
        .updateProfile(request.email)
        .pipe(tap((user) => this.auth.updateCurrentUser(user)));
    }
    return this.api.put<AuthUser, UpdateProfileRequest>('users/me', request);
  }
}
