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
import { Meta } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { EmptyStateConfig, ErrorStateConfig } from '../../../../shared/models/ui-state.model';
import { CategoryService } from '../../data-access/category.service';
import { ProductService } from '../../data-access/product.service';
import { Category, Product, ProductQuery } from '../../models/catalog.models';
import { catalogErrorMessage } from '../../utils/catalog-error';
import { ProductGridComponent } from '../../components/product-grid/product-grid.component';
import { DEMO_MODE_ENABLED } from '../../../../core/demo/demo-mode.token';

@Component({
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingComponent,
    ProductGridComponent,
    RouterLink,
  ],
  selector: 'app-home-page',
  standalone: true,
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePageComponent implements OnInit {
  protected readonly demoMode = inject(DEMO_MODE_ENABLED);
  protected readonly categories = signal<Category[]>([]);
  protected readonly newArrivals = signal<Product[]>([]);
  protected readonly categoriesLoading = signal(true);
  protected readonly productsLoading = signal(true);
  protected readonly categoriesError = signal<string | null>(null);
  protected readonly productsError = signal<string | null>(null);
  protected readonly categoryEmptyState: EmptyStateConfig = {
    title: 'Les catégories arrivent bientôt',
    message: 'Aucune catégorie publique n’est disponible pour le moment.',
  };
  protected readonly productsEmptyState: EmptyStateConfig = {
    title: 'Aucune nouveauté pour le moment',
    message: 'Les nouveaux produits publiés apparaîtront ici.',
  };
  protected readonly categoryErrorConfig = computed<ErrorStateConfig>(() => ({
    title: 'Catégories indisponibles',
    message: this.categoriesError() ?? '',
    retryLabel: 'Réessayer',
  }));
  protected readonly productsErrorConfig = computed<ErrorStateConfig>(() => ({
    title: 'Nouveautés indisponibles',
    message: this.productsError() ?? '',
    retryLabel: 'Réessayer',
  }));
  private readonly categoryService = inject(CategoryService);
  private readonly productService = inject(ProductService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly meta = inject(Meta);

  ngOnInit(): void {
    this.meta.updateTag({
      name: 'description',
      content: 'Parcourez les catégories et les nouveautés publiées dans la boutique EcoApp.',
    });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:title', content: 'EcoApp — Boutique en ligne' });
    this.meta.updateTag({
      property: 'og:description',
      content: 'Parcourez les catégories et les nouveautés publiées dans la boutique EcoApp.',
    });
    this.loadCategories();
    this.loadNewArrivals();
  }

  protected loadCategories(): void {
    this.categoriesLoading.set(true);
    this.categoriesError.set(null);
    this.categoryService
      .getAll()
      .pipe(
        finalize(() => this.categoriesLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (categories) => this.categories.set(categories),
        error: (error: unknown) => this.categoriesError.set(catalogErrorMessage(error)),
      });
  }

  protected loadNewArrivals(): void {
    this.productsLoading.set(true);
    this.productsError.set(null);
    const query: ProductQuery = {
      q: '',
      categoryId: '',
      minPrice: null,
      maxPrice: null,
      page: 0,
      size: 4,
      sort: 'createdAt,desc',
    };

    this.productService
      .search(query)
      .pipe(
        finalize(() => this.productsLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (page) => this.newArrivals.set(page.content),
        error: (error: unknown) => this.productsError.set(catalogErrorMessage(error)),
      });
  }
}
