import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { ErrorStateConfig } from '../../../../shared/models/ui-state.model';
import { Category } from '../../../storefront/models/catalog.models';
import { CategoryService } from '../../../storefront/data-access/category.service';
import { adminApiErrorMessage } from '../../utils/admin-error';

@Component({
  imports: [ErrorStateComponent, LoadingComponent, RouterLink],
  selector: 'app-admin-category-detail-page',
  standalone: true,
  templateUrl: './admin-category-detail-page.component.html',
  styleUrl: './admin-category-detail-page.component.css',
})
export class AdminCategoryDetailPageComponent implements OnInit {
  protected readonly category = signal<Category | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly errorConfig = computed<ErrorStateConfig>(() => ({
    title: 'Catégorie indisponible',
    message: this.error() ?? '',
    retryLabel: 'Réessayer',
  }));
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id');
  private readonly categories = inject(CategoryService);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.loadCategory();
  }

  protected loadCategory(): void {
    if (!this.id) {
      this.loading.set(false);
      this.error.set('Identifiant de catégorie absent.');
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.categories
      .getById(this.id)
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (category) => this.category.set(category),
        error: (error: unknown) =>
          this.error.set(adminApiErrorMessage(error, 'Impossible de charger la catégorie.')),
      });
  }
}
