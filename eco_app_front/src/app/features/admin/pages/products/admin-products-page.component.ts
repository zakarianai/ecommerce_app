import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  map,
  of,
  Subject,
  switchMap,
  tap,
} from 'rxjs';
import { PageResponse } from '../../../../core/api/page-response.model';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import {
  ConfirmDialogConfig,
  EmptyStateConfig,
  ErrorStateConfig,
  PaginationState,
} from '../../../../shared/models/ui-state.model';
import { CategoryService } from '../../../storefront/data-access/category.service';
import { ProductService } from '../../../storefront/data-access/product.service';
import { Category, Product, ProductQuery } from '../../../storefront/models/catalog.models';
import { adminApiErrorMessage } from '../../utils/admin-error';

const PAGE_SIZE = 10;

interface AdminProductQuery {
  q: string;
  categoryId: string;
  page: number;
}

type ProductResult =
  { kind: 'success'; page: PageResponse<Product> } | { kind: 'error'; error: unknown };

@Component({
  imports: [
    ConfirmDialogComponent,
    DecimalPipe,
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingComponent,
    PaginationComponent,
    ReactiveFormsModule,
    RouterLink,
  ],
  selector: 'app-admin-products-page',
  standalone: true,
  templateUrl: './admin-products-page.component.html',
  styleUrl: './admin-products-page.component.css',
})
export class AdminProductsPageComponent implements OnInit {
  protected readonly categories = signal<Category[]>([]);
  protected readonly categoryError = signal<string | null>(null);
  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly categoryFilter = new FormControl('', { nonNullable: true });
  protected readonly query = signal<AdminProductQuery>({ q: '', categoryId: '', page: 0 });
  protected readonly pageData = signal<PageResponse<Product> | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly pendingDelete = signal<Product | null>(null);
  protected readonly deletingId = signal<string | null>(null);
  protected readonly deleteConfig = signal<ConfirmDialogConfig>({
    open: false,
    title: 'Supprimer le produit',
    message: '',
    confirmLabel: 'Supprimer',
    cancelLabel: 'Annuler',
  });
  protected readonly pagination = computed<PaginationState>(() => {
    const page = this.pageData();
    return page
      ? { currentPage: page.page + 1, pageSize: page.size, totalItems: page.totalElements }
      : { currentPage: 1, pageSize: PAGE_SIZE, totalItems: 0 };
  });
  protected readonly errorConfig = computed<ErrorStateConfig>(() => ({
    title: 'Produits indisponibles',
    message: this.loadError() ?? '',
    retryLabel: 'Réessayer',
  }));
  protected readonly emptyState: EmptyStateConfig = {
    title: 'Aucun produit actif trouvé',
    message:
      'Modifiez la recherche ou le filtre de catégorie. La liste backend contient uniquement les produits actifs.',
  };
  private readonly products = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly requests = new Subject<AdminProductQuery>();

  ngOnInit(): void {
    this.requests
      .pipe(
        tap((query) => {
          this.query.set(query);
          this.loading.set(true);
          this.loadError.set(null);
          this.pageData.set(null);
        }),
        switchMap((query) => {
          const productQuery: ProductQuery = {
            q: query.q,
            categoryId: query.categoryId,
            minPrice: null,
            maxPrice: null,
            page: query.page,
            size: PAGE_SIZE,
            sort: 'name,asc',
          };
          return this.products.search(productQuery).pipe(
            map((page): ProductResult => ({ kind: 'success', page })),
            catchError((error: unknown) => of<ProductResult>({ kind: 'error', error })),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        this.loading.set(false);
        if (result.kind === 'success') {
          this.pageData.set(result.page);
          return;
        }
        this.loadError.set(
          adminApiErrorMessage(result.error, 'Impossible de charger les produits.'),
        );
      });

    this.search.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.load(0));
    this.categoryFilter.valueChanges
      .pipe(distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.load(0));

    this.loadCategories();
    this.load(0);
  }

  protected load(page: number): void {
    this.actionError.set(null);
    this.requests.next({
      q: this.search.value.trim(),
      categoryId: this.categoryFilter.value,
      page,
    });
  }

  protected onPageChanged(pageNumber: number): void {
    this.load(pageNumber - 1);
  }

  protected categoryName(categoryId: string): string {
    return this.categories().find((category) => category.id === categoryId)?.name ?? categoryId;
  }

  protected requestDelete(product: Product): void {
    this.actionError.set(null);
    this.pendingDelete.set(product);
    this.deleteConfig.set({
      open: true,
      title: 'Supprimer le produit',
      message: `Confirmez-vous la suppression de « ${product.name} » ?`,
      confirmLabel: 'Supprimer',
      cancelLabel: 'Annuler',
    });
  }

  protected cancelDelete(): void {
    if (this.deletingId() === null) {
      this.pendingDelete.set(null);
      this.deleteConfig.update((config) => ({ ...config, open: false }));
    }
  }

  protected confirmDelete(): void {
    const product = this.pendingDelete();
    if (!product || this.deletingId() !== null) {
      return;
    }

    this.deletingId.set(product.id);
    this.products
      .delete(product.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          const currentPage = this.pageData();
          const nextPage =
            currentPage && currentPage.content.length === 1 && currentPage.page > 0
              ? currentPage.page - 1
              : this.query().page;
          this.pendingDelete.set(null);
          this.deleteConfig.update((config) => ({ ...config, open: false }));
          this.notice.set('Le produit a été supprimé.');
          this.load(nextPage);
          this.deletingId.set(null);
        },
        error: (error: unknown) => {
          this.actionError.set(adminApiErrorMessage(error, 'Impossible de supprimer le produit.'));
          this.deletingId.set(null);
        },
      });
  }

  private loadCategories(): void {
    this.categoryService
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (categories) => this.categories.set(categories),
        error: (error: unknown) =>
          this.categoryError.set(
            adminApiErrorMessage(error, 'Les noms de catégories ne sont pas disponibles.'),
          ),
      });
  }
}
