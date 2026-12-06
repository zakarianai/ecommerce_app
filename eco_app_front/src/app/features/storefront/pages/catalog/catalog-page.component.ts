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
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { Meta } from '@angular/platform-browser';
import { catchError, distinctUntilChanged, map, of, Subject, switchMap, tap } from 'rxjs';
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
import { CategoryService } from '../../data-access/category.service';
import { ProductService } from '../../data-access/product.service';
import {
  Category,
  PRODUCT_SORT_OPTIONS,
  Product,
  ProductFilterValues,
  ProductQuery,
  ProductSort,
} from '../../models/catalog.models';
import { catalogErrorMessage } from '../../utils/catalog-error';
import { ProductFiltersComponent } from '../../components/product-filters/product-filters.component';
import { ProductGridComponent } from '../../components/product-grid/product-grid.component';

const PAGE_SIZE = 12;
const DEFAULT_SORT: ProductSort = 'createdAt,desc';

type CatalogResult =
  { kind: 'success'; page: PageResponse<Product> } | { kind: 'error'; error: unknown };

function isProductSort(value: string | null): value is ProductSort {
  return value !== null && PRODUCT_SORT_OPTIONS.some((option) => option.value === value);
}

function parseNonNegativeInteger(value: string | null, fallback: number): number {
  if (value === null || !/^\d+$/.test(value)) {
    return fallback;
  }
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : fallback;
}

function parsePrice(value: string | null): number | null {
  if (value === null || value.trim() === '') {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function queryFromParams(params: ParamMap): ProductQuery {
  const sort = params.get('sort');
  return {
    q: params.get('q')?.trim() ?? '',
    categoryId: params.get('categoryId') ?? '',
    minPrice: parsePrice(params.get('minPrice')),
    maxPrice: parsePrice(params.get('maxPrice')),
    sort: isProductSort(sort) ? sort : DEFAULT_SORT,
    page: parseNonNegativeInteger(params.get('page'), 0),
    size: PAGE_SIZE,
  };
}

function sameQuery(left: ProductQuery, right: ProductQuery): boolean {
  return (
    left.q === right.q &&
    left.categoryId === right.categoryId &&
    left.minPrice === right.minPrice &&
    left.maxPrice === right.maxPrice &&
    left.sort === right.sort &&
    left.page === right.page
  );
}

@Component({
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingComponent,
    PaginationComponent,
    ProductFiltersComponent,
    ProductGridComponent,
  ],
  selector: 'app-catalog-page',
  standalone: true,
  templateUrl: './catalog-page.component.html',
  styleUrl: './catalog-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogPageComponent implements OnInit {
  protected readonly filtersOpen = signal(false);
  protected readonly categories = signal<Category[]>([]);
  protected readonly categoriesLoading = signal(true);
  protected readonly categoriesError = signal<string | null>(null);
  protected readonly filters = signal<ProductFilterValues>({
    q: '',
    categoryId: '',
    minPrice: null,
    maxPrice: null,
    sort: DEFAULT_SORT,
  });
  protected readonly query = signal<ProductQuery>({
    ...this.filters(),
    page: 0,
    size: PAGE_SIZE,
  });
  protected readonly pageData = signal<PageResponse<Product> | null>(null);
  protected readonly productsLoading = signal(true);
  protected readonly productsError = signal<string | null>(null);
  protected readonly pagination = computed<PaginationState>(() => {
    const page = this.pageData();
    return page
      ? {
          currentPage: page.page + 1,
          pageSize: page.size,
          totalItems: page.totalElements,
        }
      : { currentPage: 1, pageSize: PAGE_SIZE, totalItems: 0 };
  });
  protected readonly productErrorConfig = computed<ErrorStateConfig>(() => ({
    title: 'Catalogue indisponible',
    message: this.productsError() ?? '',
    retryLabel: 'Réessayer',
  }));
  protected readonly emptyState: EmptyStateConfig = {
    title: 'Aucun produit trouvé',
    message: 'Modifiez vos filtres ou votre recherche pour afficher d’autres produits.',
  };
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly categoryService = inject(CategoryService);
  private readonly productService = inject(ProductService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly meta = inject(Meta);
  private readonly productRequests = new Subject<ProductQuery>();

  ngOnInit(): void {
    this.meta.updateTag({
      name: 'description',
      content: 'Recherchez et filtrez les produits disponibles dans la boutique EcoApp.',
    });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:title', content: 'Catalogue produits | EcoApp' });
    this.meta.updateTag({
      property: 'og:description',
      content: 'Recherchez et filtrez les produits disponibles dans la boutique EcoApp.',
    });
    this.loadCategories();
    this.productRequests
      .pipe(
        tap((query) => {
          this.query.set(query);
          this.filters.set({
            q: query.q,
            categoryId: query.categoryId,
            minPrice: query.minPrice,
            maxPrice: query.maxPrice,
            sort: query.sort,
          });
          this.productsLoading.set(true);
          this.productsError.set(null);
          this.pageData.set(null);
        }),
        switchMap((query) =>
          this.productService.search(query).pipe(
            map((page): CatalogResult => ({ kind: 'success', page })),
            catchError((error: unknown) => of<CatalogResult>({ kind: 'error', error })),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        this.productsLoading.set(false);
        if (result.kind === 'success') {
          this.pageData.set(result.page);
          return;
        }
        this.productsError.set(catalogErrorMessage(result.error));
      });

    this.route.queryParamMap
      .pipe(
        map(queryFromParams),
        distinctUntilChanged(sameQuery),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((query) => this.productRequests.next(query));
  }

  protected onFiltersChanged(filters: ProductFilterValues): void {
    this.filtersOpen.set(false);
    this.navigateToQuery({ ...this.query(), ...filters, page: 0 });
  }

  protected openFilters(): void {
    this.filtersOpen.set(true);
  }

  protected closeFilters(): void {
    this.filtersOpen.set(false);
  }

  protected onPageChanged(pageNumber: number): void {
    this.navigateToQuery({ ...this.query(), page: pageNumber - 1 });
  }

  protected retryProducts(): void {
    this.productRequests.next(this.query());
  }

  protected retryCategories(): void {
    this.loadCategories();
  }

  private loadCategories(): void {
    this.categoriesLoading.set(true);
    this.categoriesError.set(null);
    this.categoryService
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (categories) => {
          this.categories.set(categories);
          this.categoriesLoading.set(false);
        },
        error: (error: unknown) => {
          this.categoriesError.set(catalogErrorMessage(error));
          this.categoriesLoading.set(false);
        },
      });
  }

  private navigateToQuery(query: ProductQuery): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        q: query.q || null,
        categoryId: query.categoryId || null,
        minPrice: query.minPrice,
        maxPrice: query.maxPrice,
        sort: query.sort === DEFAULT_SORT ? null : query.sort,
        page: query.page === 0 ? null : query.page,
      },
      replaceUrl: true,
    });
  }
}
