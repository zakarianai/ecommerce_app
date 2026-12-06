import { Component, DestroyRef, inject, input, OnChanges, OnInit, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { debounceTime, distinctUntilChanged, filter } from 'rxjs';
import { Category, PRODUCT_SORT_OPTIONS, ProductFilterValues } from '../../models/catalog.models';

function validatePriceRange(control: AbstractControl) {
  const minPrice = control.get('minPrice')?.value;
  const maxPrice = control.get('maxPrice')?.value;
  return typeof minPrice === 'number' && typeof maxPrice === 'number' && minPrice > maxPrice
    ? { priceRange: true }
    : null;
}

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-product-filters',
  standalone: true,
  templateUrl: './product-filters.component.html',
  styleUrl: './product-filters.component.css',
})
export class ProductFiltersComponent implements OnChanges, OnInit {
  readonly categories = input<readonly Category[]>([]);
  readonly filters = input.required<ProductFilterValues>();
  readonly filtersChanged = output<ProductFilterValues>();
  protected readonly sortOptions = PRODUCT_SORT_OPTIONS;
  readonly form = new FormGroup(
    {
      q: new FormControl('', { nonNullable: true }),
      categoryId: new FormControl('', { nonNullable: true }),
      minPrice: new FormControl<number | null>(null, Validators.min(0)),
      maxPrice: new FormControl<number | null>(null, Validators.min(0)),
      sort: new FormControl<ProductFilterValues['sort']>('createdAt,desc', { nonNullable: true }),
    },
    { validators: validatePriceRange },
  );
  private readonly destroyRef = inject(DestroyRef);

  ngOnChanges(): void {
    this.form.patchValue(this.filters(), { emitEvent: false });
  }

  ngOnInit(): void {
    this.form.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(
          (previous, current) => JSON.stringify(previous) === JSON.stringify(current),
        ),
        filter(() => this.form.valid),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        const value = this.form.getRawValue();
        this.filtersChanged.emit({
          ...value,
          q: value.q.trim(),
          categoryId: value.categoryId,
        });
      });
  }

  protected resetFilters(): void {
    this.form.reset({
      q: '',
      categoryId: '',
      minPrice: null,
      maxPrice: null,
      sort: 'createdAt,desc',
    });
  }
}
