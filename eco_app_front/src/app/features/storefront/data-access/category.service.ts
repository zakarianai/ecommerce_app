import { HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { EMPTY, expand, map, Observable, reduce } from 'rxjs';
import { ApiService } from '../../../core/api/api.service';
import { DEMO_MODE_ENABLED } from '../../../core/demo/demo-mode.token';
import { PageResponse } from '../../../core/api/page-response.model';
import { DemoDataService } from '../../../demo-data/demo-data.service';
import { Category, CategoryRequest } from '../models/catalog.models';

const CATEGORY_PAGE_SIZE = 100;

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly api = inject(ApiService);
  private readonly demoMode = inject(DEMO_MODE_ENABLED);
  private readonly demoData = inject(DemoDataService);

  list(name = '', page = 0, size = CATEGORY_PAGE_SIZE): Observable<PageResponse<Category>> {
    if (this.demoMode) {
      return this.demoData.listCategories(name, page, size);
    }
    let params = new HttpParams().set('page', page).set('size', size).set('sort', 'name,asc');
    if (name.trim()) {
      params = params.set('name', name.trim());
    }

    return this.api.get<PageResponse<Category>>('categories', { params });
  }

  getAll(): Observable<Category[]> {
    if (this.demoMode) {
      return this.demoData.getCategories();
    }
    return this.list().pipe(
      expand((page) => (page.last ? EMPTY : this.list('', page.page + 1))),
      map((page) => page.content),
      reduce((categories, page) => categories.concat(page), [] as Category[]),
    );
  }

  getById(id: string): Observable<Category> {
    if (this.demoMode) {
      return this.demoData.getCategory(id);
    }
    return this.api.get<Category>(`categories/${encodeURIComponent(id)}`);
  }

  create(category: CategoryRequest): Observable<Category> {
    if (this.demoMode) {
      return this.demoData.createCategory(category);
    }
    return this.api.post<Category, CategoryRequest>('categories', category);
  }

  update(id: string, category: CategoryRequest): Observable<Category> {
    if (this.demoMode) {
      return this.demoData.updateCategory(id, category);
    }
    return this.api.put<Category, CategoryRequest>(
      `categories/${encodeURIComponent(id)}`,
      category,
    );
  }

  delete(id: string): Observable<void> {
    if (this.demoMode) {
      return this.demoData.deleteCategory(id);
    }
    return this.api.delete<void>(`categories/${encodeURIComponent(id)}`);
  }
}
