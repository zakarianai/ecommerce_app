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
import { finalize, forkJoin, map } from 'rxjs';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { ErrorStateConfig } from '../../../../shared/models/ui-state.model';
import { CategoryService } from '../../../storefront/data-access/category.service';
import { ProductService } from '../../../storefront/data-access/product.service';
import { adminApiErrorMessage } from '../../utils/admin-error';
import { DEMO_MODE_ENABLED } from '../../../../core/demo/demo-mode.token';
import { DemoDataService } from '../../../../demo-data/demo-data.service';

@Component({
  imports: [ErrorStateComponent, LoadingComponent],
  selector: 'app-admin-dashboard-page',
  standalone: true,
  templateUrl: './admin-dashboard-page.component.html',
  styleUrl: './admin-dashboard-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminDashboardPageComponent implements OnInit {
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly activeProductCount = signal<number | null>(null);
  protected readonly categoryCount = signal<number | null>(null);
  protected readonly errorConfig = computed<ErrorStateConfig>(() => ({
    title: 'Vue d’ensemble indisponible',
    message: this.error() ?? '',
    retryLabel: 'Réessayer',
  }));
  private readonly products = inject(ProductService);
  private readonly categories = inject(CategoryService);
  protected readonly demoMode = inject(DEMO_MODE_ENABLED);
  private readonly demoData = inject(DemoDataService);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.loadOverview();
  }

  protected loadOverview(): void {
    this.loading.set(true);
    this.error.set(null);
    const request = this.demoMode
      ? this.demoData.getAdminSummary()
      : forkJoin({
          products: this.products.search({
            q: '',
            categoryId: '',
            minPrice: null,
            maxPrice: null,
            page: 0,
            size: 1,
            sort: 'name,asc',
          }),
          categories: this.categories.list('', 0, 1),
        }).pipe(
          map(({ products, categories }) => ({
            activeProductCount: products.totalElements,
            categoryCount: categories.totalElements,
          })),
        );

    request
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (summary) => {
          this.activeProductCount.set(summary.activeProductCount);
          this.categoryCount.set(summary.categoryCount);
        },
        error: (error: unknown) =>
          this.error.set(
            adminApiErrorMessage(error, 'Impossible de charger les données administratives.'),
          ),
      });
  }
}
