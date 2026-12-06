import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { getAuthErrorMessage } from '../../../../core/auth/auth-error';
import { DEMO_MODE_ENABLED } from '../../../../core/demo/demo-mode.token';
import { DEMO_LOGIN_EMAIL, DEMO_LOGIN_PASSWORD } from '../../../../demo-data/mock-users';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import { HeaderComponent } from '../../../../shared/components/header/header.component';

@Component({
  imports: [FooterComponent, HeaderComponent, ReactiveFormsModule, RouterLink],
  selector: 'app-login-page',
  standalone: true,
  templateUrl: './login-page.component.html',
})
export class LoginPageComponent {
  private readonly auth = inject(AuthService);
  protected readonly demoMode = inject(DEMO_MODE_ENABLED);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly submitting = signal(false);
  protected readonly passwordVisible = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly success = signal(false);
  protected readonly demoEmail = DEMO_LOGIN_EMAIL;
  protected readonly demoPassword = DEMO_LOGIN_PASSWORD;
  protected readonly returnUrl = this.getSafeReturnUrl();

  readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(320)],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(10), Validators.maxLength(72)],
    }),
  });

  protected togglePasswordVisibility(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  protected fillDemoCredentials(): void {
    if (!this.demoMode) {
      return;
    }
    this.form.setValue({ email: this.demoEmail, password: this.demoPassword });
    this.errorMessage.set(null);
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.submitting()) {
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    this.success.set(false);
    this.auth
      .login(this.form.getRawValue())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false)),
      )
      .subscribe({
        next: () => this.success.set(true),
        error: (error: unknown) => this.errorMessage.set(getAuthErrorMessage(error, 'login')),
      });
  }

  private getSafeReturnUrl(): string {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    return returnUrl?.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : '/account';
  }
}
