import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthUser } from '../../../../core/auth/auth.models';
import { AuthService } from '../../../../core/auth/auth.service';
import { AccountService } from '../../data-access/account.service';
import { CustomerProfilePageComponent } from './customer-profile-page.component';

const profile: AuthUser = {
  id: 'user-1',
  email: 'buyer@example.com',
  enabled: true,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('CustomerProfilePageComponent', () => {
  let accountService: {
    getProfile: ReturnType<typeof vi.fn>;
    updateProfile: ReturnType<typeof vi.fn>;
  };
  let authService: { updateCurrentUser: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    accountService = {
      getProfile: vi.fn(() => of(profile)),
      updateProfile: vi.fn((request: { email: string }) =>
        of({ ...profile, email: request.email }),
      ),
    };
    authService = { updateCurrentUser: vi.fn() };
    TestBed.configureTestingModule({
      imports: [CustomerProfilePageComponent],
      providers: [
        { provide: AccountService, useValue: accountService },
        { provide: AuthService, useValue: authService },
      ],
    });
  });

  it('updates only the backend-supported email field and synchronizes the session user', () => {
    const fixture = TestBed.createComponent(CustomerProfilePageComponent);
    fixture.detectChanges();
    fixture.componentInstance.form.controls.email.setValue('updated@example.com');
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    expect(accountService.updateProfile).toHaveBeenCalledWith({ email: 'updated@example.com' });
    expect(authService.updateCurrentUser).toHaveBeenCalledWith({
      ...profile,
      email: 'updated@example.com',
    });
    expect(fixture.nativeElement.textContent).toContain('a été mise à jour');
  });
});
