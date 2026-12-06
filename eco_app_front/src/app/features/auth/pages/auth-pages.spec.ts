import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_BASE_URL } from '../../../core/api/api.config';
import { LoginPageComponent } from './login/login-page.component';
import { RegisterPageComponent } from './register/register-page.component';

describe('authentication forms', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [LoginPageComponent, RegisterPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '/api/v1' },
      ],
    });
  });

  it('validates email and password lengths on login', () => {
    const fixture = TestBed.createComponent(LoginPageComponent);
    const { form } = fixture.componentInstance;

    expect(form.invalid).toBe(true);
    form.controls.email.setValue('not-an-email');
    form.controls.password.setValue('short');
    expect(form.invalid).toBe(true);

    form.controls.email.setValue('buyer@example.com');
    form.controls.password.setValue('StrongPassword123');
    expect(form.valid).toBe(true);
  });

  it('requires matching passwords and submits no confirmation field', () => {
    const fixture = TestBed.createComponent(RegisterPageComponent);
    const { form } = fixture.componentInstance;

    form.controls.email.setValue('new-user@example.com');
    form.controls.password.setValue('StrongPassword123');
    form.controls.passwordConfirmation.setValue('DifferentPassword123');
    expect(form.invalid).toBe(true);

    form.controls.passwordConfirmation.setValue('StrongPassword123');
    expect(form.valid).toBe(true);
    expect(Object.keys(form.getRawValue())).toEqual(['email', 'password', 'passwordConfirmation']);
  });
});
