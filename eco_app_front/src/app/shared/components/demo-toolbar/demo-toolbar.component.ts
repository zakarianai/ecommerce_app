import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { DEMO_MODE_ENABLED } from '../../../core/demo/demo-mode.token';
import { DemoDataScenario, DemoDataService } from '../../../demo-data/demo-data.service';

@Component({
  imports: [RouterLink],
  selector: 'app-demo-toolbar',
  standalone: true,
  templateUrl: './demo-toolbar.component.html',
  styleUrl: './demo-toolbar.component.css',
})
export class DemoToolbarComponent {
  protected readonly enabled = inject(DEMO_MODE_ENABLED);
  protected readonly data = inject(DemoDataService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected setScenario(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === 'normal' || value === 'empty' || value === 'error' || value === 'loading') {
      this.data.setScenario(value satisfies DemoDataScenario);
    }
  }

  protected restart(): void {
    this.data.reset();
    this.auth.clearSession();
    void this.router.navigateByUrl('/demo');
  }
}
