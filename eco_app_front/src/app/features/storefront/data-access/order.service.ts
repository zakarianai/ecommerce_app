import { HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { EMPTY, expand, map, Observable, reduce } from 'rxjs';
import { ApiService } from '../../../core/api/api.service';
import { DEMO_MODE_ENABLED } from '../../../core/demo/demo-mode.token';
import { PageResponse } from '../../../core/api/page-response.model';
import { DemoDataService } from '../../../demo-data/demo-data.service';
import { Order } from '../models/checkout.models';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly api = inject(ApiService);
  private readonly demoMode = inject(DEMO_MODE_ENABLED);
  private readonly demoData = inject(DemoDataService);

  getHistory(page = 0, size = 20): Observable<PageResponse<Order>> {
    if (this.demoMode) {
      return this.demoData.getOrderHistory(page, size);
    }
    const params = new HttpParams()
      .set('page', page)
      .set('size', size)
      .set('sort', 'createdAt,desc');

    return this.api.get<PageResponse<Order>>('orders', { params });
  }

  getAllHistory(size = 100): Observable<Order[]> {
    if (this.demoMode) {
      return this.demoData.getAllOrders(size);
    }
    return this.getHistory(0, size).pipe(
      expand((page) =>
        page.last || page.page >= page.totalPages - 1
          ? EMPTY
          : this.getHistory(page.page + 1, size),
      ),
      map((page) => page.content),
      reduce((orders, page) => orders.concat(page), [] as Order[]),
    );
  }

  getById(id: string): Observable<Order> {
    if (this.demoMode) {
      return this.demoData.getOrder(id);
    }
    return this.api.get<Order>(`orders/${encodeURIComponent(id)}`);
  }
}
