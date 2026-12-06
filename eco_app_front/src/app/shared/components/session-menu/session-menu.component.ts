import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  imports: [RouterLink],
  selector: 'app-session-menu',
  standalone: true,
  templateUrl: './session-menu.component.html',
})
export class SessionMenuComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly loggingOut = signal(false);
  protected readonly logoutError = signal<string | null>(null);

  protected logout(): void {
    if (this.loggingOut()) {
      return;
    }

    this.loggingOut.set(true);
    this.logoutError.set(null);
    this.auth
      .logout()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loggingOut.set(false)),
      )
      .subscribe({
        next: () => void this.router.navigateByUrl('/'),
        error: () =>
          this.logoutError.set(
            'La session locale est fermée, mais le serveur n’a pas confirmé la révocation.',
          ),
      });
  }
}
