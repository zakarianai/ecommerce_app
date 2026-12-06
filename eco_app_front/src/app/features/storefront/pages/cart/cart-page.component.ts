import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, map, of } from 'rxjs';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { ErrorStateConfig } from '../../../../shared/models/ui-state.model';
import { CartService } from '../../data-access/cart.service';
import { ProductService } from '../../data-access/product.service';
import { Cart, CartItem } from '../../models/checkout.models';
import { ProductPricePipe } from '../../pipes/product-price.pipe';
import { commerceErrorMessage, isNotFoundError } from '../../utils/commerce-error';
import { DEMO_MODE_ENABLED } from '../../../../core/demo/demo-mode.token';
import { getDemoProductImageForId } from '../../../../demo-data/mock-product-media';

type ItemAvailability =
  | { state: 'available'; stockQuantity: number }
  | { state: 'insufficient'; stockQuantity: number }
  | { state: 'unavailable'; message: string }
  | { state: 'unverified'; message: string };

interface AvailabilityResult {
  itemId: string;
  availability: ItemAvailability;
}

@Component({
  imports: [ErrorStateComponent, LoadingComponent, ProductPricePipe, RouterLink],
  selector: 'app-cart-page',
  standalone: true,
  templateUrl: './cart-page.component.html',
  styleUrl: './cart-page.component.css',
})
export class CartPageComponent implements OnInit {
  protected readonly demoMode = inject(DEMO_MODE_ENABLED);
  protected readonly cart = signal<Cart | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly checkingAvailability = signal(false);
  protected readonly availability = signal<Record<string, ItemAvailability>>({});
  protected readonly pendingItemIds = signal<ReadonlySet<string>>(new Set());
  protected readonly itemErrors = signal<Record<string, string>>({});
  protected readonly errorConfig = computed<ErrorStateConfig>(() => ({
    title: 'Panier indisponible',
    message: this.loadError() ?? '',
    retryLabel: 'Réessayer',
  }));
  protected readonly canCheckout = computed(() => {
    const cart = this.cart();
    return (
      cart !== null &&
      cart.items.length > 0 &&
      !this.loading() &&
      !this.checkingAvailability() &&
      this.pendingItemIds().size === 0 &&
      cart.items.every((item) => this.availability()[item.id]?.state === 'available')
    );
  });
  private readonly cartService = inject(CartService);
  private readonly productService = inject(ProductService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.loadCart();
  }

  protected loadCart(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.cartService
      .getCart()
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (cart) => {
          this.cart.set(cart);
          this.itemErrors.set({});
          this.checkAvailability(cart.items);
        },
        error: (error: unknown) =>
          this.loadError.set(
            commerceErrorMessage(error, 'Impossible de charger votre panier. Réessayez.'),
          ),
      });
  }

  protected changeQuantity(item: CartItem, quantity: number): void {
    if (quantity < 1 || this.pendingItemIds().has(item.id) || this.checkingAvailability()) {
      return;
    }

    this.clearItemError(item.id);
    this.setItemPending(item.id, true);
    this.cartService
      .updateItem(item.id, quantity)
      .pipe(
        finalize(() => this.setItemPending(item.id, false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (cart) => {
          this.cart.set(cart);
          this.checkAvailability(cart.items);
        },
        error: (error: unknown) => {
          this.setItemError(
            item.id,
            commerceErrorMessage(
              error,
              'La quantité n’a pas été modifiée. Le stock a peut-être changé.',
            ),
          );
          this.refreshAvailability();
        },
      });
  }

  protected removeItem(item: CartItem): void {
    if (this.pendingItemIds().has(item.id) || this.checkingAvailability()) {
      return;
    }

    this.clearItemError(item.id);
    this.setItemPending(item.id, true);
    this.cartService
      .removeItem(item.id)
      .pipe(
        finalize(() => this.setItemPending(item.id, false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (cart) => {
          this.cart.set(cart);
          this.checkAvailability(cart.items);
        },
        error: (error: unknown) =>
          this.setItemError(
            item.id,
            commerceErrorMessage(error, 'Impossible de supprimer cet article. Réessayez.'),
          ),
      });
  }

  protected canIncrease(item: CartItem): boolean {
    if (this.pendingItemIds().has(item.id) || this.checkingAvailability()) {
      return false;
    }
    const availability = this.availability()[item.id];
    return (
      availability === undefined ||
      availability.state === 'unverified' ||
      (availability.state === 'available' && item.quantity < availability.stockQuantity)
    );
  }

  protected availabilityMessage(item: CartItem): string | null {
    const availability = this.availability()[item.id];
    if (!availability) {
      return this.checkingAvailability() ? 'Vérification du stock…' : null;
    }
    if (availability.state === 'insufficient') {
      return availability.stockQuantity > 0
        ? `Seulement ${availability.stockQuantity} unité(s) sont actuellement disponibles.`
        : 'Ce produit est actuellement en rupture de stock.';
    }
    if (availability.state === 'unavailable' || availability.state === 'unverified') {
      return availability.message;
    }
    return this.demoMode
      ? 'Stock du catalogue de démonstration vérifié localement.'
      : 'Stock vérifié.';
  }

  protected demoImage(productId: string): string | null {
    return this.demoMode ? getDemoProductImageForId(productId) : null;
  }

  protected isItemUnavailable(item: CartItem): boolean {
    const state = this.availability()[item.id]?.state;
    return state === 'insufficient' || state === 'unavailable';
  }

  protected itemError(itemId: string): string | null {
    return this.itemErrors()[itemId] ?? null;
  }

  protected isItemPending(itemId: string): boolean {
    return this.pendingItemIds().has(itemId);
  }

  protected goToCheckout(): void {
    if (this.canCheckout()) {
      void this.router.navigateByUrl('/checkout');
    }
  }

  private checkAvailability(items: readonly CartItem[]): void {
    if (items.length === 0) {
      this.availability.set({});
      this.checkingAvailability.set(false);
      return;
    }

    this.checkingAvailability.set(true);
    const checks = items.map((item) =>
      this.productService.getById(item.productId).pipe(
        map((product): AvailabilityResult => ({
          itemId: item.id,
          availability:
            product.stockQuantity >= item.quantity
              ? { state: 'available', stockQuantity: product.stockQuantity }
              : { state: 'insufficient', stockQuantity: product.stockQuantity },
        })),
        catchError((error: unknown) =>
          of<AvailabilityResult>({
            itemId: item.id,
            availability: isNotFoundError(error)
              ? { state: 'unavailable', message: 'Ce produit n’est plus disponible.' }
              : {
                  state: 'unverified',
                  message: commerceErrorMessage(
                    error,
                    'La disponibilité du stock n’a pas pu être vérifiée.',
                  ),
                },
          }),
        ),
      ),
    );

    forkJoin(checks)
      .pipe(
        finalize(() => this.checkingAvailability.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (results) => {
          this.availability.set(
            Object.fromEntries(results.map(({ itemId, availability }) => [itemId, availability])),
          );
        },
        error: () => {
          this.availability.set(
            Object.fromEntries(
              items.map((item) => [
                item.id,
                {
                  state: 'unverified' as const,
                  message: 'La disponibilité du stock n’a pas pu être vérifiée.',
                },
              ]),
            ),
          );
        },
      });
  }

  private refreshAvailability(): void {
    const items = this.cart()?.items ?? [];
    this.checkAvailability(items);
  }

  private setItemPending(itemId: string, pending: boolean): void {
    this.pendingItemIds.update((current) => {
      const next = new Set(current);
      if (pending) {
        next.add(itemId);
      } else {
        next.delete(itemId);
      }
      return next;
    });
  }

  private setItemError(itemId: string, message: string): void {
    this.itemErrors.update((errors) => ({ ...errors, [itemId]: message }));
  }

  private clearItemError(itemId: string): void {
    this.itemErrors.update((errors) => {
      const next = { ...errors };
      delete next[itemId];
      return next;
    });
  }
}
