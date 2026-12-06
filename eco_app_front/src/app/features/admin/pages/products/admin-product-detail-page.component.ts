import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { ErrorStateConfig } from '../../../../shared/models/ui-state.model';
import { Product } from '../../../storefront/models/catalog.models';
import { ProductService } from '../../../storefront/data-access/product.service';
import { adminApiErrorMessage } from '../../utils/admin-error';

@Component({
  imports: [DecimalPipe, ErrorStateComponent, LoadingComponent, RouterLink],
  selector: 'app-admin-product-detail-page',
  standalone: true,
  templateUrl: './admin-product-detail-page.component.html',
  styleUrl: './admin-product-detail-page.component.css',
})
export class AdminProductDetailPageComponent implements OnInit {
  protected readonly product = signal<Product | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly errorConfig = computed<ErrorStateConfig>(() => ({
    title: 'Produit indisponible',
    message: this.error() ?? '',
    retryLabel: 'Réessayer',
  }));
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id');
  private readonly products = inject(ProductService);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.loadProduct();
  }

  protected loadProduct(): void {
    if (!this.id) {
      this.loading.set(false);
      this.error.set('Identifiant de produit absent.');
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.products
      .getById(this.id)
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (product) => this.product.set(product),
        error: (error: unknown) =>
          this.error.set(adminApiErrorMessage(error, 'Impossible de charger le produit.')),
      });
  }
}
