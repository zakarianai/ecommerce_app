import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, finalize, of } from 'rxjs';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { ErrorStateConfig } from '../../../../shared/models/ui-state.model';
import { CategoryService } from '../../../storefront/data-access/category.service';
import { ProductService } from '../../../storefront/data-access/product.service';
import { Category, Product, ProductRequest } from '../../../storefront/models/catalog.models';
import { adminApiErrorMessage } from '../../utils/admin-error';

@Component({
  imports: [ErrorStateComponent, LoadingComponent, ReactiveFormsModule, RouterLink],
  selector: 'app-admin-product-form-page',
  standalone: true,
  templateUrl: './admin-product-form-page.component.html',
  styleUrl: './admin-product-form-page.component.css',
})
export class AdminProductFormPageComponent implements OnInit {
  protected readonly categories = signal<Category[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saveError = signal<string | null>(null);
  protected readonly saveSuccess = signal<string | null>(null);
  protected readonly createdProductId = signal<string | null>(null);
  protected readonly isEditing: boolean;
  protected readonly errorConfig = computed<ErrorStateConfig>(() => ({
    title: 'Formulaire indisponible',
    message: this.loadError() ?? '',
    retryLabel: 'Réessayer',
  }));
  protected readonly form = new FormGroup({
    sku: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(64)],
    }),
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(180)],
    }),
    slug: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(200)],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(4000)],
    }),
    price: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^\d{1,17}(\.\d{1,2})?$/)],
    }),
    stockQuantity: new FormControl('0', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(/^\d+$/),
        Validators.min(0),
        Validators.max(2147483647),
      ],
    }),
    active: new FormControl(true, { nonNullable: true }),
    categoryId: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id');
  private readonly products = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    this.isEditing = this.id !== null;
  }

  ngOnInit(): void {
    this.loadFormData();
  }

  protected loadFormData(): void {
    this.loading.set(true);
    this.loadError.set(null);
    const productRequest = this.id ? this.products.getById(this.id) : null;
    const requests = forkJoin({
      categories: this.categoryService.getAll(),
      product: productRequest ?? of(null),
    });

    requests
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (result) => {
          this.categories.set(result.categories);
          if (result.product) {
            this.fillForm(result.product);
          }
        },
        error: (error: unknown) =>
          this.loadError.set(
            adminApiErrorMessage(error, 'Impossible de charger le formulaire produit.'),
          ),
      });
  }

  protected saveProduct(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving() || this.createdProductId()) {
      return;
    }

    const values = this.form.getRawValue();
    const request: ProductRequest = {
      sku: values.sku.trim(),
      name: values.name.trim(),
      slug: values.slug.trim(),
      description: values.description.trim() || null,
      price: Number(values.price),
      stockQuantity: Number(values.stockQuantity),
      active: values.active,
      categoryId: values.categoryId,
    };

    this.saving.set(true);
    this.saveError.set(null);
    this.saveSuccess.set(null);
    const operation = this.id
      ? this.products.update(this.id, request)
      : this.products.create(request);
    operation
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (product) => {
          this.fillForm(product);
          this.form.markAsPristine();
          if (this.id) {
            this.saveSuccess.set('Le produit a été mis à jour.');
          } else {
            this.createdProductId.set(product.id);
            this.saveSuccess.set('Le produit a été créé.');
          }
        },
        error: (error: unknown) =>
          this.saveError.set(adminApiErrorMessage(error, 'Impossible d’enregistrer le produit.')),
      });
  }

  protected startAnotherProduct(): void {
    this.form.reset({
      sku: '',
      name: '',
      slug: '',
      description: '',
      price: '',
      stockQuantity: '0',
      active: true,
      categoryId: '',
    });
    this.createdProductId.set(null);
    this.saveSuccess.set(null);
  }

  private fillForm(product: Product): void {
    this.form.patchValue({
      sku: product.sku,
      name: product.name,
      slug: product.slug,
      description: product.description ?? '',
      price: String(product.price),
      stockQuantity: String(product.stockQuantity),
      active: product.active,
      categoryId: product.categoryId,
    });
  }
}
