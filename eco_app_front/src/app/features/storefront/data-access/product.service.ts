import { HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/api/api.service';
import { DEMO_MODE_ENABLED } from '../../../core/demo/demo-mode.token';
import { DemoDataService } from '../../../demo-data/demo-data.service';
import { PageResponse } from '../../../core/api/page-response.model';
import { Product, ProductQuery, ProductRequest } from '../models/catalog.models';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly api = inject(ApiService);
  private readonly demoMode = inject(DEMO_MODE_ENABLED);
  private readonly demoData = inject(DemoDataService);

  search(query: ProductQuery): Observable<PageResponse<Product>> {
    if (this.demoMode) {
      return this.demoData.searchProducts(query);
    }

    let params = new HttpParams()
      .set('page', query.page)
      .set('size', query.size)
      .set('sort', query.sort);

    if (query.q.trim()) {
      params = params.set('q', query.q.trim());
    }
    if (query.categoryId) {
      params = params.set('categoryId', query.categoryId);
    }
    if (query.minPrice !== null) {
      params = params.set('minPrice', query.minPrice);
    }
    if (query.maxPrice !== null) {
      params = params.set('maxPrice', query.maxPrice);
    }

    return this.api.get<PageResponse<Product>>('products', { params });
  }

  getById(id: string): Observable<Product> {
    if (this.demoMode) {
      return this.demoData.getProduct(id);
    }
    return this.api.get<Product>(`products/${encodeURIComponent(id)}`);
  }

  create(product: ProductRequest): Observable<Product> {
    if (this.demoMode) {
      return this.demoData.createProduct(product);
    }
    return this.api.post<Product, ProductRequest>('products', product);
  }

  update(id: string, product: ProductRequest): Observable<Product> {
    if (this.demoMode) {
      return this.demoData.updateProduct(id, product);
    }
    return this.api.put<Product, ProductRequest>(`products/${encodeURIComponent(id)}`, product);
  }

  delete(id: string): Observable<void> {
    if (this.demoMode) {
      return this.demoData.deleteProduct(id);
    }
    return this.api.delete<void>(`products/${encodeURIComponent(id)}`);
  }
}
