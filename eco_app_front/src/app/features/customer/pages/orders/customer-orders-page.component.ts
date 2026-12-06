import { DOCUMENT } from '@angular/common';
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
import { finalize } from 'rxjs';
import { PageResponse } from '../../../../core/api/page-response.model';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import {
  EmptyStateConfig,
  ErrorStateConfig,
  PaginationState,
} from '../../../../shared/models/ui-state.model';
import { OrderService } from '../../../storefront/data-access/order.service';
import { Order } from '../../../storefront/models/checkout.models';
import { commerceErrorMessage } from '../../../storefront/utils/commerce-error';
import { orderStatusLabel } from '../../../storefront/utils/order-status';
import { ordersToCsv } from '../../utils/order-export';

@Component({
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingComponent,
    PaginationComponent,
    RouterLink,
  ],
  selector: 'app-customer-orders-page',
  standalone: true,
  templateUrl: './customer-orders-page.component.html',
  styleUrl: './customer-orders-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerOrdersPageComponent implements OnInit {
  protected readonly orders = signal<PageResponse<Order> | null>(null);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = 10;
  protected readonly loading = signal(true);
  protected readonly exporting = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly exportError = signal<string | null>(null);
  protected readonly exportSuccess = signal<string | null>(null);
  protected readonly emptyState: EmptyStateConfig = {
    title: 'Aucune commande',
    message: 'Vos commandes apparaîtront ici lorsqu’elles seront disponibles.',
  };
  protected readonly errorConfig = computed<ErrorStateConfig>(() => ({
    title: 'Historique indisponible',
    message: this.loadError() ?? '',
    retryLabel: 'Réessayer',
  }));
  protected readonly pagination = computed<PaginationState>(() => ({
    currentPage: this.pageIndex() + 1,
    pageSize: this.orders()?.size ?? this.pageSize,
    totalItems: this.orders()?.totalElements ?? 0,
  }));
  private readonly orderService = inject(OrderService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);

  ngOnInit(): void {
    this.loadOrders();
  }

  protected loadOrders(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.orderService
      .getHistory(this.pageIndex(), this.pageSize)
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (orders) => this.orders.set(orders),
        error: (error: unknown) =>
          this.loadError.set(
            commerceErrorMessage(error, 'Impossible de charger vos commandes. Réessayez.'),
          ),
      });
  }

  protected changePage(page: number): void {
    const orders = this.orders();
    if (!orders || page < 1 || page > orders.totalPages || page === this.pageIndex() + 1) {
      return;
    }

    this.pageIndex.set(page - 1);
    this.loadOrders();
  }

  protected exportOrders(): void {
    if (this.loading() || this.exporting() || (this.orders()?.totalElements ?? 0) === 0) {
      return;
    }

    this.exporting.set(true);
    this.exportError.set(null);
    this.exportSuccess.set(null);
    this.orderService
      .getAllHistory()
      .pipe(
        finalize(() => this.exporting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (orders) => {
          if (orders.length === 0) {
            this.exportError.set('Aucune commande disponible pour l’export.');
            return;
          }

          if (!this.downloadCsv(ordersToCsv(orders))) {
            this.exportError.set('Le navigateur n’a pas pu générer le fichier CSV.');
            return;
          }
          this.exportSuccess.set(
            `${orders.length} ${orders.length === 1 ? 'commande exportée' : 'commandes exportées'}.`,
          );
        },
        error: (error: unknown) =>
          this.exportError.set(
            commerceErrorMessage(
              error,
              'Impossible de charger toutes vos commandes pour l’export.',
            ),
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

  private downloadCsv(content: string): boolean {
    const view = this.document.defaultView;
    if (!view) {
      return false;
    }

    try {
      const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
      const url = view.URL.createObjectURL(blob);
      const link = this.document.createElement('a');
      link.href = url;
      link.download = 'mes-commandes.csv';
      link.hidden = true;
      this.document.body.append(link);
      link.click();
      link.remove();
      view.requestAnimationFrame(() => view.URL.revokeObjectURL(url));
      return true;
    } catch {
      return false;
    }
  }
}
