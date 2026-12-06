import { TestBed } from '@angular/core/testing';
import { ProductFilterValues } from '../../models/catalog.models';
import { ProductFiltersComponent } from './product-filters.component';

const initialFilters: ProductFilterValues = {
  q: '',
  categoryId: '',
  minPrice: null,
  maxPrice: null,
  sort: 'createdAt,desc',
};

describe('ProductFiltersComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ProductFiltersComponent] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('debounces search and emits backend-supported filters', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(ProductFiltersComponent);
    fixture.componentRef.setInput('filters', initialFilters);
    fixture.componentRef.setInput('categories', []);
    fixture.detectChanges();

    let emittedFilters: ProductFilterValues | undefined;
    const subscription = fixture.componentInstance.filtersChanged.subscribe(
      (filters) => (emittedFilters = filters),
    );
    fixture.componentInstance.form.controls.q.setValue('  bottle  ');

    vi.advanceTimersByTime(299);
    expect(emittedFilters).toBeUndefined();
    vi.advanceTimersByTime(1);

    expect(emittedFilters).toEqual({ ...initialFilters, q: 'bottle' });
    subscription.unsubscribe();
  });

  it('does not emit an invalid price range', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(ProductFiltersComponent);
    fixture.componentRef.setInput('filters', initialFilters);
    fixture.componentRef.setInput('categories', []);
    fixture.detectChanges();

    let emissionCount = 0;
    const subscription = fixture.componentInstance.filtersChanged.subscribe(() => emissionCount++);
    fixture.componentInstance.form.controls.minPrice.setValue(20);
    fixture.componentInstance.form.controls.maxPrice.setValue(10);
    vi.advanceTimersByTime(300);

    expect(fixture.componentInstance.form.hasError('priceRange')).toBe(true);
    expect(emissionCount).toBe(0);
    subscription.unsubscribe();
  });
});
