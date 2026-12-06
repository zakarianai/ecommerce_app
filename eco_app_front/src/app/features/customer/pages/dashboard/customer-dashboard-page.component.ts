import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { ErrorStateConfig } from '../../../../shared/models/ui-state.model';
import { AccountService } from '../../data-access/account.service';
import { AddressService } from '../../../storefront/data-access/address.service';
import { OrderService } from '../../../storefront/data-access/order.service';
import { Order } from '../../../storefront/models/checkout.models';
import { commerceErrorMessage } from '../../../storefront/utils/commerce-error';
import { orderStatusLabel } from '../../../storefront/utils/order-status';
import { DEMO_MODE_ENABLED } from '../../../../core/demo/demo-mode.token';
import { DemoDataService } from '../../../../demo-data/demo-data.service';
import { DemoCustomerDashboard } from '../../../../demo-data/mock-dashboard';

@Component({
  imports: [ErrorStateComponent, LoadingComponent, RouterLink],
  selector: 'app-customer-dashboard-page',
  standalone: true,
  templateUrl: './customer-dashboard-page.component.html',
  styleUrl: './customer-dashboard-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerDashboardPageComponent implements OnInit {
  protected readonly data = signal<DemoCustomerDashboard | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly errorConfig = computed<ErrorStateConfig>(() => ({
    title: 'Vue d’ensemble indisponible',
    message: this.loadError() ?? '',
    retryLabel: 'Réessayer',
  }));
  private readonly accountService = inject(AccountService);
  private readonly addressService = inject(AddressService);
  private readonly orderService = inject(OrderService);
  private readonly demoMode = inject(DEMO_MODE_ENABLED);
  private readonly demoData = inject(DemoDataService);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.loadDashboard();
  }

  protected loadDashboard(): void {
    this.loading.set(true);
    this.loadError.set(null);
    const request = this.demoMode
      ? this.demoData.getCustomerDashboard()
      : forkJoin({
          profile: this.accountService.getProfile(),
          addresses: this.addressService.getAddresses(),
          orders: this.orderService.getHistory(0, 5),
        });

    request
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (data) => this.data.set(data),
        error: (error: unknown) =>
          this.loadError.set(
            commerceErrorMessage(error, 'Impossible de charger votre espace client. Réessayez.'),
          ),
      });
  }

  protected statusLabel(status: Order['status']): string {
    return orderStatusLabel(status);
  }

  protected formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? value
      : new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(date);
  }

  protected formatMoney(value: number, currency: string): string {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency }).format(value);
  }
}
