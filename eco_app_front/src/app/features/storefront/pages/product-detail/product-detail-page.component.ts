import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, ParamMap, Router, RouterLink } from '@angular/router';
import { catchError, filter, finalize, map, of, Subject, switchMap, tap } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { EmptyStateConfig, ErrorStateConfig } from '../../../../shared/models/ui-state.model';
import { CartService } from '../../data-access/cart.service';
import { ProductService } from '../../data-access/product.service';
import { Product } from '../../models/catalog.models';
import { catalogErrorMessage } from '../../utils/catalog-error';
import { ProductGalleryComponent } from '../../components/product-gallery/product-gallery.component';
import { ProductPricePipe } from '../../pipes/product-price.pipe';
import { commerceErrorMessage } from '../../utils/commerce-error';
import { DEMO_MODE_ENABLED } from '../../../../core/demo/demo-mode.token';
import { getDemoProductImages } from '../../../../demo-data/mock-product-media';

type ProductResult = { kind: 'success'; product: Product } | { kind: 'error'; error: unknown };

@Component({
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingComponent,
    ProductGalleryComponent,
    ProductPricePipe,
    RouterLink,
  ],
  selector: 'app-product-detail-page',
  standalone: true,
  templateUrl: './product-detail-page.component.html',
  styleUrl: './product-detail-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductDetailPageComponent implements OnInit {
  protected readonly product = signal<Product | null>(null);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly requestedQuantity = signal(1);
  protected readonly addingToCart = signal(false);
  protected readonly addError = signal<string | null>(null);
  protected readonly addSuccess = signal<string | null>(null);
  protected readonly auth = inject(AuthService);
  protected readonly demoMode = inject(DEMO_MODE_ENABLED);
  protected readonly errorConfig = signal<ErrorStateConfig>({
    title: 'Produit indisponible',
    message: '',
    retryLabel: 'Réessayer',
  });
  protected readonly notFoundState: EmptyStateConfig = {
    title: 'Produit introuvable',
    message: 'Ce produit n’existe pas ou n’est plus disponible.',
  };
  private readonly route = inject(ActivatedRoute);
  private readonly productService = inject(ProductService);
  private readonly cartService = inject(CartService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);
  private readonly productId = signal<string | null>(null);
  private readonly productRequests = new Subject<string>();

  ngOnInit(): void {
    this.productRequests
      .pipe(
        tap((id) => {
          this.setMetadata(
            'Produit | EcoApp',
            'Consultez les informations du produit dans la boutique EcoApp.',
          );
          this.productId.set(id);
          this.product.set(null);
          this.requestedQuantity.set(1);
          this.addingToCart.set(false);
          this.addError.set(null);
          this.addSuccess.set(null);
          this.loading.set(true);
          this.notFound.set(false);
          this.loadError.set(null);
        }),
        switchMap((id) =>
          this.productService.getById(id).pipe(
            map((product): ProductResult => ({ kind: 'success', product })),
            catchError((error: unknown) => of<ProductResult>({ kind: 'error', error })),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        this.loading.set(false);
        if (result.kind === 'success') {
          this.product.set(result.product);
          const description =
            result.product.description?.replace(/\s+/g, ' ').trim().slice(0, 160) ||
            `Consultez le produit ${result.product.name} dans la boutique EcoApp.`;
          this.setMetadata(`${result.product.name} | EcoApp`, description);
          return;
        }
        if (result.error instanceof HttpErrorResponse && result.error.status === 404) {
          this.notFound.set(true);
          this.setMetadata(
            'Produit introuvable | EcoApp',
            'Ce produit n’existe pas ou n’est plus disponible dans la boutique EcoApp.',
          );
          return;
        }
        const message = catalogErrorMessage(result.error);
        this.loadError.set(message);
        this.setMetadata(
          'Produit indisponible | EcoApp',
          'Les informations de ce produit ne sont pas disponibles pour le moment.',
        );
        this.errorConfig.set({
          title: 'Impossible de charger ce produit',
          message,
          retryLabel: 'Réessayer',
        });
      });

    this.route.paramMap
      .pipe(
        map((params: ParamMap) => params.get('id')),
        filter((id): id is string => id !== null),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((id) => this.productRequests.next(id));
  }

  protected retry(): void {
    const id = this.productId();
    if (id !== null) {
      this.productRequests.next(id);
    }
  }

  protected changeRequestedQuantity(delta: number): void {
    const product = this.product();
    if (!product || product.stockQuantity < 1) {
      return;
    }

    this.requestedQuantity.update((quantity) =>
      Math.min(product.stockQuantity, Math.max(1, quantity + delta)),
    );
  }

  protected imagesFor(product: Product): readonly string[] {
    return this.demoMode ? getDemoProductImages(product) : [];
  }

  protected addToCart(): void {
    const product = this.product();
    if (!product || product.stockQuantity < 1 || this.addingToCart()) {
      return;
    }
    if (!this.auth.hasSession()) {
      void this.router.navigate(['/login'], {
        queryParams: { returnUrl: this.router.url },
      });
      return;
    }

    this.addingToCart.set(true);
    this.addError.set(null);
    this.addSuccess.set(null);
    const quantity = Math.min(this.requestedQuantity(), product.stockQuantity);
    this.cartService
      .addItem(product.id, quantity)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.addingToCart.set(false)),
      )
      .subscribe({
        next: () =>
          this.addSuccess.set(
            `${quantity} ${quantity === 1 ? 'unité ajoutée' : 'unités ajoutées'} au panier.`,
          ),
        error: (error: unknown) =>
          this.addError.set(
            commerceErrorMessage(
              error,
              'Impossible d’ajouter ce produit. Le stock a peut-être changé.',
            ),
          ),
      });
  }

  private setMetadata(title: string, description: string): void {
    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:type', content: 'product' });
  }
}
