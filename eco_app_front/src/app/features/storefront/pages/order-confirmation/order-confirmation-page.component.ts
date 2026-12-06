import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, filter, map, of, switchMap, tap } from 'rxjs';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { ErrorStateConfig } from '../../../../shared/models/ui-state.model';
import { OrderService } from '../../data-access/order.service';
import { Order } from '../../models/checkout.models';
import { commerceErrorMessage } from '../../utils/commerce-error';
import { ORDER_STATUS_STEPS, orderStatusIndex, orderStatusLabel } from '../../utils/order-status';

type OrderResult = { kind: 'success'; order: Order } | { kind: 'error'; error: unknown };

@Component({
  imports: [ErrorStateComponent, LoadingComponent, RouterLink],
  selector: 'app-order-confirmation-page',
  standalone: true,
  templateUrl: './order-confirmation-page.component.html',
  styleUrl: './order-confirmation-page.component.css',
})
export class OrderConfirmationPageComponent implements OnInit {
  protected readonly order = signal<Order | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly statusSteps = ORDER_STATUS_STEPS;
  protected readonly errorConfig = signal<ErrorStateConfig>({
    title: 'Commande indisponible',
    message: '',
    retryLabel: 'Réessayer',
  });
  private readonly route = inject(ActivatedRoute);
  private readonly orderService = inject(OrderService);
  private readonly destroyRef = inject(DestroyRef);
  private orderId: string | null = null;

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        map((params) => params.get('id')),
        filter((id): id is string => id !== null),
        tap((id) => {
          this.orderId = id;
          this.order.set(null);
          this.loading.set(true);
          this.loadError.set(null);
        }),
        switchMap((id) =>
          this.orderService.getById(id).pipe(
            map((order): OrderResult => ({ kind: 'success', order })),
            catchError((error: unknown) => of<OrderResult>({ kind: 'error', error })),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        this.loading.set(false);
        if (result.kind === 'success') {
          this.order.set(result.order);
          return;
        }

        const message = commerceErrorMessage(
          result.error,
          'Impossible de charger cette commande. Vérifiez son identifiant et réessayez.',
        );
        this.loadError.set(message);
        this.errorConfig.set({
          title: 'Commande indisponible',
          message,
          retryLabel: 'Réessayer',
        });
      });
  }

  protected retry(): void {
    const id = this.orderId;
    if (!id) {
      return;
    }

    this.loading.set(true);
    this.loadError.set(null);
    this.orderService
      .getById(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (order) => {
          this.order.set(order);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          const message = commerceErrorMessage(
            error,
            'Impossible de charger cette commande. Vérifiez son identifiant et réessayez.',
          );
          this.loadError.set(message);
          this.errorConfig.set({
            title: 'Commande indisponible',
            message,
            retryLabel: 'Réessayer',
          });
          this.loading.set(false);
        },
      });
  }

  protected statusLabel(status: Order['status']): string {
    return orderStatusLabel(status);
  }

  protected isStatusReached(currentStatus: Order['status'], stepStatus: Order['status']): boolean {
    const currentIndex = orderStatusIndex(currentStatus);
    return currentIndex >= 0 && currentIndex >= orderStatusIndex(stepStatus);
  }

  protected isCurrentStatus(currentStatus: Order['status'], stepStatus: Order['status']): boolean {
    return currentStatus === stepStatus;
  }

  protected formatMoney(value: number, currency: string): string {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency,
    }).format(value);
  }

  protected formatDate(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return new Intl.DateTimeFormat('fr-FR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  }
}
