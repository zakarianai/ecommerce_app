import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthUser } from '../../../../core/auth/auth.models';
import { AuthService } from '../../../../core/auth/auth.service';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { ErrorStateConfig } from '../../../../shared/models/ui-state.model';
import { AccountService } from '../../data-access/account.service';
import { commerceErrorMessage } from '../../../storefront/utils/commerce-error';

@Component({
  imports: [ErrorStateComponent, LoadingComponent, ReactiveFormsModule],
  selector: 'app-customer-profile-page',
  standalone: true,
  templateUrl: './customer-profile-page.component.html',
  styleUrl: './customer-profile-page.component.css',
})
export class CustomerProfilePageComponent implements OnInit {
  protected readonly profile = signal<AuthUser | null>(null);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saveError = signal<string | null>(null);
  protected readonly saveSuccess = signal<string | null>(null);
  protected readonly errorConfig = computed<ErrorStateConfig>(() => ({
    title: 'Profil indisponible',
    message: this.loadError() ?? '',
    retryLabel: 'Réessayer',
  }));
  readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(320)],
    }),
  });
  private readonly accountService = inject(AccountService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.loadProfile();
  }

  protected loadProfile(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.accountService
      .getProfile()
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (profile) => {
          this.profile.set(profile);
          this.form.controls.email.setValue(profile.email);
        },
        error: (error: unknown) =>
          this.loadError.set(
            commerceErrorMessage(error, 'Impossible de charger votre profil. Réessayez.'),
          ),
      });
  }

  protected saveProfile(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) {
      return;
    }

    this.saving.set(true);
    this.saveError.set(null);
    this.saveSuccess.set(null);
    this.accountService
      .updateProfile({ email: this.form.controls.email.value.trim() })
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (profile) => {
          this.profile.set(profile);
          this.form.controls.email.setValue(profile.email);
          this.auth.updateCurrentUser(profile);
          this.saveSuccess.set('Votre adresse e-mail a été mise à jour.');
        },
        error: (error: unknown) =>
          this.saveError.set(
            commerceErrorMessage(error, 'Impossible de mettre à jour votre profil. Réessayez.'),
          ),
      });
  }
}
