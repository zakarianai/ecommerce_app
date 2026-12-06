import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CategoryService } from '../../../storefront/data-access/category.service';
import { ProductService } from '../../../storefront/data-access/product.service';
import { Category, Product } from '../../../storefront/models/catalog.models';
import { AdminProductFormPageComponent } from './admin-product-form-page.component';

const category: Category = {
  id: '4f424b3d-5e4d-40ac-9fbc-9c2f38319f1e',
  name: 'Accessories',
  slug: 'accessories',
  description: null,
  createdAt: '',
  updatedAt: '',
};

const product: Product = {
  id: 'c70bfe8c-774a-4f4f-9f8d-4c613b74ac95',
  sku: 'ECO-100',
  name: 'Reusable bottle',
  slug: 'reusable-bottle',
  description: null,
  price: 19.9,
  stockQuantity: 4,
  active: true,
  categoryId: category.id,
  createdAt: '',
  updatedAt: '',
};

describe('AdminProductFormPageComponent', () => {
  let productService: {
    create: ReturnType<typeof vi.fn>;
    getById: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };
  let categoryService: { getAll: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    productService = {
      create: vi.fn(() => of(product)),
      getById: vi.fn(() => of(product)),
      update: vi.fn(() => of(product)),
    };
    categoryService = { getAll: vi.fn(() => of([category])) };
    TestBed.configureTestingModule({
      imports: [AdminProductFormPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({}) } },
        },
        { provide: ProductService, useValue: productService },
        { provide: CategoryService, useValue: categoryService },
      ],
    });
  });

  it('submits the validated product fields using the API request shape', () => {
    const fixture = TestBed.createComponent(AdminProductFormPageComponent);
    fixture.detectChanges();

    setField(fixture, 'sku', ' ECO-100 ');
    setField(fixture, 'name', ' Reusable bottle ');
    setField(fixture, 'slug', ' reusable-bottle ');
    setField(fixture, 'description', ' Durable bottle ');
    setField(fixture, 'price', '19.90');
    setField(fixture, 'stockQuantity', '4');
    setField(fixture, 'categoryId', category.id);
    submit(fixture);

    expect(productService.create).toHaveBeenCalledWith({
      sku: 'ECO-100',
      name: 'Reusable bottle',
      slug: 'reusable-bottle',
      description: 'Durable bottle',
      price: 19.9,
      stockQuantity: 4,
      active: true,
      categoryId: category.id,
    });
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Le produit a été créé.');
  });

  it('rejects invalid decimal prices without calling the backend', () => {
    const fixture = TestBed.createComponent(AdminProductFormPageComponent);
    fixture.detectChanges();
    setField(fixture, 'price', '19.999');
    submit(fixture);

    expect(productService.create).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'au plus 17 chiffres entiers et 2 décimales',
    );
  });

  it('shows backend authorization errors instead of hiding a failed save', () => {
    productService.create.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 403, statusText: 'Forbidden' })),
    );
    const fixture = TestBed.createComponent(AdminProductFormPageComponent);
    fixture.detectChanges();
    setValidProductFields(fixture);
    submit(fixture);

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Vérifiez que le compte dispose du rôle ADMIN.',
    );
  });
});

function setValidProductFields(fixture: ComponentFixture<AdminProductFormPageComponent>): void {
  setField(fixture, 'sku', 'ECO-100');
  setField(fixture, 'name', 'Reusable bottle');
  setField(fixture, 'slug', 'reusable-bottle');
  setField(fixture, 'price', '19.90');
  setField(fixture, 'stockQuantity', '4');
  setField(fixture, 'categoryId', category.id);
}

function setField(
  fixture: ComponentFixture<AdminProductFormPageComponent>,
  name: string,
  value: string,
): void {
  const field = fixture.nativeElement.querySelector(`[formControlName="${name}"]`) as
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
  field.value = value;
  field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? 'change' : 'input'));
  fixture.detectChanges();
}

function submit(fixture: ComponentFixture<AdminProductFormPageComponent>): void {
  const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  fixture.detectChanges();
}
