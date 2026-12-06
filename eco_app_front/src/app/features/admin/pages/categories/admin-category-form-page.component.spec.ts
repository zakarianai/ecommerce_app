import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { CategoryService } from '../../../storefront/data-access/category.service';
import { Category } from '../../../storefront/models/catalog.models';
import { AdminCategoryFormPageComponent } from './admin-category-form-page.component';

const category: Category = {
  id: '4f424b3d-5e4d-40ac-9fbc-9c2f38319f1e',
  name: 'Accessories',
  slug: 'accessories',
  description: 'Useful everyday objects',
  createdAt: '',
  updatedAt: '',
};

describe('AdminCategoryFormPageComponent', () => {
  let categoryService: {
    create: ReturnType<typeof vi.fn>;
    getById: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    categoryService = {
      create: vi.fn(() => of(category)),
      getById: vi.fn(() => of(category)),
      update: vi.fn(() => of(category)),
    };
    TestBed.configureTestingModule({
      imports: [AdminCategoryFormPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({}) } },
        },
        { provide: CategoryService, useValue: categoryService },
      ],
    });
  });

  it('submits the validated category fields using the API request shape', () => {
    const fixture = TestBed.createComponent(AdminCategoryFormPageComponent);
    fixture.detectChanges();
    setField(fixture, 'name', ' Accessories ');
    setField(fixture, 'slug', ' accessories ');
    setField(fixture, 'description', ' Useful everyday objects ');
    submit(fixture);

    expect(categoryService.create).toHaveBeenCalledWith({
      name: 'Accessories',
      slug: 'accessories',
      description: 'Useful everyday objects',
    });
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'La catégorie a été créée.',
    );
  });

  it('requires a category name and slug before submitting', () => {
    const fixture = TestBed.createComponent(AdminCategoryFormPageComponent);
    fixture.detectChanges();
    setField(fixture, 'name', 'Accessories');
    submit(fixture);

    expect(categoryService.create).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Le slug est obligatoire.',
    );
  });
});

function setField(
  fixture: ComponentFixture<AdminCategoryFormPageComponent>,
  name: string,
  value: string,
): void {
  const field = fixture.nativeElement.querySelector(`[formControlName="${name}"]`) as
    HTMLInputElement | HTMLTextAreaElement;
  field.value = value;
  field.dispatchEvent(new Event('input'));
  fixture.detectChanges();
}

function submit(fixture: ComponentFixture<AdminCategoryFormPageComponent>): void {
  const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  fixture.detectChanges();
}
