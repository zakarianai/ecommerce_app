import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-vendor-dashboard-page',
  standalone: true,
  templateUrl: './vendor-dashboard-page.component.html',
  styleUrl: './vendor-dashboard-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VendorDashboardPageComponent {}
