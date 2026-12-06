import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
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
import { Category } from '../../../storefront/models/catalog.models';
import { adminApiErrorMessage } from '../../utils/admin-error';

const PAGE_SIZE = 10;

interface AdminCategoryQuery {
  name: string;
  page: number;
}

type CategoryResult =
  { kind: 'success'; page: PageResponse<Category> } | { kind: 'error'; error: unknown };

@Component({
  imports: [
    ConfirmDialogComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingComponent,
    PaginationComponent,
    ReactiveFormsModule,
    RouterLink,
  ],
  selector: 'app-admin-categories-page',
  standalone: true,
  templateUrl: './admin-categories-page.component.html',
  styleUrl: './admin-categories-page.component.css',
})
export class AdminCategoriesPageComponent implements OnInit {
  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly query = signal<AdminCategoryQuery>({ name: '', page: 0 });
  protected readonly pageData = signal<PageResponse<Category> | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly pendingDelete = signal<Category | null>(null);
  protected readonly deletingId = signal<string | null>(null);
  protected readonly deleteConfig = signal<ConfirmDialogConfig>({
    open: false,
    title: 'Supprimer la catégorie',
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
    title: 'Catégories indisponibles',
    message: this.loadError() ?? '',
    retryLabel: 'Réessayer',
  }));
  protected readonly emptyState: EmptyStateConfig = {
    title: 'Aucune catégorie trouvée',
    message: 'Modifiez votre recherche pour afficher d’autres catégories.',
  };
  private readonly categories = inject(CategoryService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly requests = new Subject<AdminCategoryQuery>();

  ngOnInit(): void {
    this.requests
      .pipe(
        tap((query) => {
          this.query.set(query);
          this.loading.set(true);
          this.loadError.set(null);
          this.pageData.set(null);
        }),
        switchMap((query) =>
          this.categories.list(query.name, query.page, PAGE_SIZE).pipe(
            map((page): CategoryResult => ({ kind: 'success', page })),
            catchError((error: unknown) => of<CategoryResult>({ kind: 'error', error })),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        this.loading.set(false);
        if (result.kind === 'success') {
          this.pageData.set(result.page);
          return;
        }
        this.loadError.set(
          adminApiErrorMessage(result.error, 'Impossible de charger les catégories.'),
        );
      });

    this.search.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.load(0));
    this.load(0);
  }

  protected load(page: number): void {
    this.actionError.set(null);
    this.requests.next({ name: this.search.value.trim(), page });
  }

  protected onPageChanged(pageNumber: number): void {
    this.load(pageNumber - 1);
  }

  protected requestDelete(category: Category): void {
    this.actionError.set(null);
    this.pendingDelete.set(category);
    this.deleteConfig.set({
      open: true,
      title: 'Supprimer la catégorie',
      message: `Confirmez-vous la suppression de « ${category.name} » ?`,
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
    const category = this.pendingDelete();
    if (!category || this.deletingId() !== null) {
      return;
    }

    this.deletingId.set(category.id);
    this.categories
      .delete(category.id)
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
          this.notice.set('La catégorie a été supprimée.');
          this.load(nextPage);
          this.deletingId.set(null);
        },
        error: (error: unknown) => {
          this.actionError.set(
            adminApiErrorMessage(error, 'Impossible de supprimer la catégorie.'),
          );
          this.deletingId.set(null);
        },
      });
  }
}
