import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthUser } from '../../../../core/auth/auth.models';
import { AuthService } from '../../../../core/auth/auth.service';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { AccountService } from '../../data-access/account.service';
import { commerceErrorMessage } from '../../../storefront/utils/commerce-error';

@Component({
  imports: [LoadingComponent, RouterLink],
  selector: 'app-customer-settings-page',
  standalone: true,
  templateUrl: './customer-settings-page.component.html',
  styleUrl: './customer-settings-page.component.css',
})
export class CustomerSettingsPageComponent implements OnInit {
  protected readonly profile = signal<AuthUser | null>(null);
  protected readonly loading = signal(true);
  protected readonly loggingOut = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  private readonly accountService = inject(AccountService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.loadSettings();
  }

  protected loadSettings(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.accountService
      .getProfile()
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (profile) => this.profile.set(profile),
        error: (error: unknown) =>
          this.errorMessage.set(
            commerceErrorMessage(error, 'Impossible de charger les paramètres du compte.'),
          ),
      });
  }

  protected logout(): void {
    if (this.loggingOut()) {
      return;
    }

    this.loggingOut.set(true);
    this.errorMessage.set(null);
    this.auth
      .logout()
      .pipe(
        finalize(() => this.loggingOut.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => void this.router.navigateByUrl('/'),
        error: () =>
          this.errorMessage.set(
            'La session locale est fermée, mais le serveur n’a pas confirmé sa révocation.',
          ),
      });
  }
}
