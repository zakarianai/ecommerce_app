import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { getAuthErrorMessage } from '../../../../core/auth/auth-error';
import { DEMO_MODE_ENABLED } from '../../../../core/demo/demo-mode.token';
import { DEMO_LOGIN_EMAIL, DEMO_LOGIN_PASSWORD } from '../../../../demo-data/mock-users';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import { HeaderComponent } from '../../../../shared/components/header/header.component';

@Component({
  imports: [FooterComponent, HeaderComponent, ReactiveFormsModule, RouterLink],
  selector: 'app-register-page',
  standalone: true,
  templateUrl: './register-page.component.html',
})
export class RegisterPageComponent {
  private readonly auth = inject(AuthService);
  protected readonly demoMode = inject(DEMO_MODE_ENABLED);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly submitting = signal(false);
  protected readonly passwordVisible = signal(false);
  protected readonly confirmationVisible = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly success = signal(false);
  protected readonly demoEmail = DEMO_LOGIN_EMAIL;
  protected readonly demoPassword = DEMO_LOGIN_PASSWORD;

  protected fillDemoCredentials(): void {
    if (!this.demoMode) {
      return;
    }
    this.form.setValue({
      email: this.demoEmail,
      password: this.demoPassword,
      passwordConfirmation: this.demoPassword,
    });
    this.errorMessage.set(null);
  }

  readonly form = new FormGroup(
    {
      email: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.email, Validators.maxLength(320)],
      }),
      password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(10), Validators.maxLength(72)],
      }),
      passwordConfirmation: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    { validators: (group: AbstractControl): ValidationErrors | null => this.passwordsMatch(group) },
  );

  protected togglePasswordVisibility(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  protected toggleConfirmationVisibility(): void {
    this.confirmationVisible.update((visible) => !visible);
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.submitting()) {
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    this.success.set(false);
    const { email, password } = this.form.getRawValue();
    this.auth
      .register({ email, password })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false)),
      )
      .subscribe({
        next: () => this.success.set(true),
        error: (error: unknown) => this.errorMessage.set(getAuthErrorMessage(error, 'register')),
      });
  }

  private passwordsMatch(group: AbstractControl): ValidationErrors | null {
    const password = group.get('password')?.value;
    const confirmation = group.get('passwordConfirmation')?.value;
    return password === confirmation ? null : { passwordMismatch: true };
  }
}
