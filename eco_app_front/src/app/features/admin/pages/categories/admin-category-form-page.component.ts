import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, Observable, of } from 'rxjs';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { ErrorStateConfig } from '../../../../shared/models/ui-state.model';
import { Category } from '../../../storefront/models/catalog.models';
import { CategoryRequest } from '../../../storefront/models/catalog.models';
import { CategoryService } from '../../../storefront/data-access/category.service';
import { adminApiErrorMessage } from '../../utils/admin-error';

@Component({
  imports: [ErrorStateComponent, LoadingComponent, ReactiveFormsModule, RouterLink],
  selector: 'app-admin-category-form-page',
  standalone: true,
  templateUrl: './admin-category-form-page.component.html',
  styleUrl: './admin-category-form-page.component.css',
})
export class AdminCategoryFormPageComponent implements OnInit {
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saveError = signal<string | null>(null);
  protected readonly saveSuccess = signal<string | null>(null);
  protected readonly createdCategoryId = signal<string | null>(null);
  protected readonly isEditing: boolean;
  protected readonly errorConfig = computed<ErrorStateConfig>(() => ({
    title: 'Formulaire indisponible',
    message: this.loadError() ?? '',
    retryLabel: 'Réessayer',
  }));
  protected readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(120)],
    }),
    slug: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(150)],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(2000)],
    }),
  });
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id');
  private readonly categories = inject(CategoryService);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    this.isEditing = this.id !== null;
  }

  ngOnInit(): void {
    this.loadCategory();
  }

  protected loadCategory(): void {
    this.loading.set(true);
    this.loadError.set(null);
    const request: Observable<Category | null> = this.id
      ? this.categories.getById(this.id)
      : of(null);
    request
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (category) => {
          if (category) {
            this.fillForm(category);
          }
        },
        error: (error: unknown) =>
          this.loadError.set(
            adminApiErrorMessage(error, 'Impossible de charger le formulaire catégorie.'),
          ),
      });
  }

  protected saveCategory(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving() || this.createdCategoryId()) {
      return;
    }

    const values = this.form.getRawValue();
    const request: CategoryRequest = {
      name: values.name.trim(),
      slug: values.slug.trim(),
      description: values.description.trim() || null,
    };

    this.saving.set(true);
    this.saveError.set(null);
    this.saveSuccess.set(null);
    const operation = this.id
      ? this.categories.update(this.id, request)
      : this.categories.create(request);
    operation
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (category) => {
          this.fillForm(category);
          this.form.markAsPristine();
          if (this.id) {
            this.saveSuccess.set('La catégorie a été mise à jour.');
          } else {
            this.createdCategoryId.set(category.id);
            this.saveSuccess.set('La catégorie a été créée.');
          }
        },
        error: (error: unknown) =>
          this.saveError.set(adminApiErrorMessage(error, 'Impossible d’enregistrer la catégorie.')),
      });
  }

  protected startAnotherCategory(): void {
    this.form.reset({ name: '', slug: '', description: '' });
    this.createdCategoryId.set(null);
    this.saveSuccess.set(null);
  }

  private fillForm(category: Category): void {
    this.form.patchValue({
      name: category.name,
      slug: category.slug,
      description: category.description ?? '',
    });
  }
}
