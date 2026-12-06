import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/api/api.service';
import { DEMO_MODE_ENABLED } from '../../../core/demo/demo-mode.token';
import { DemoDataService } from '../../../demo-data/demo-data.service';
import { Cart } from '../models/checkout.models';

export interface AddCartItemRequest {
  productId: string;
  quantity: number;
}

export interface UpdateCartItemRequest {
  quantity: number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly api = inject(ApiService);
  private readonly demoMode = inject(DEMO_MODE_ENABLED);
  private readonly demoData = inject(DemoDataService);

  getCart(): Observable<Cart> {
    if (this.demoMode) {
      return this.demoData.getCart();
    }
    return this.api.get<Cart>('cart');
  }

  addItem(productId: string, quantity: number): Observable<Cart> {
    if (this.demoMode) {
      return this.demoData.addCartItem(productId, quantity);
    }
    return this.api.post<Cart, AddCartItemRequest>('cart/items', { productId, quantity });
  }

  updateItem(itemId: string, quantity: number): Observable<Cart> {
    if (this.demoMode) {
      return this.demoData.updateCartItem(itemId, quantity);
    }
    return this.api.put<Cart, UpdateCartItemRequest>(`cart/items/${encodeURIComponent(itemId)}`, {
      quantity,
    });
  }

  removeItem(itemId: string): Observable<Cart> {
    if (this.demoMode) {
      return this.demoData.removeCartItem(itemId);
    }
    return this.api.delete<Cart>(`cart/items/${encodeURIComponent(itemId)}`);
  }

  clearCart(): Observable<Cart> {
    if (this.demoMode) {
      return this.demoData.clearCart();
    }
    return this.api.delete<Cart>('cart/items');
  }
}
