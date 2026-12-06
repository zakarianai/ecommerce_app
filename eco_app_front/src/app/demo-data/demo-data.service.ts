import { Injectable, signal } from '@angular/core';
import { Observable, delay, map, of, throwError } from 'rxjs';
import { PageResponse } from '../core/api/page-response.model';
import { AuthCredentials, AuthUser } from '../core/auth/auth.models';
import {
  Address,
  AddressRequest,
  Cart,
  Order,
} from '../features/storefront/models/checkout.models';
import {
  Category,
  CategoryRequest,
  Product,
  ProductQuery,
  ProductRequest,
} from '../features/storefront/models/catalog.models';
import { DEMO_LOGIN_EMAIL, DEMO_LOGIN_PASSWORD, DEMO_USER } from './mock-users';
import { MOCK_ADDRESSES } from './mock-addresses';
import { MOCK_CART } from './mock-cart';
import { MOCK_CATEGORIES } from './mock-categories';
import { MOCK_ORDERS } from './mock-orders';
import { MOCK_PRODUCTS } from './mock-products';
import { createDemoAdminSummary } from './mock-admin';
import { DemoCustomerDashboard } from './mock-dashboard';

export type DemoDataScenario = 'normal' | 'empty' | 'error' | 'loading';

@Injectable({ providedIn: 'root' })
export class DemoDataService {
  readonly scenario = signal<DemoDataScenario>('normal');
  private readonly products = signal<Product[]>([...MOCK_PRODUCTS]);
  private readonly categories = signal<Category[]>([...MOCK_CATEGORIES]);
  private readonly cart = signal<Cart>(copyCart(MOCK_CART));
  private readonly addresses = signal<Address[]>([...MOCK_ADDRESSES]);
  private readonly orders = signal<Order[]>([...MOCK_ORDERS]);
  private readonly profile = signal<AuthUser>({ ...DEMO_USER });
  private nextProductId = 1;
  private nextCategoryId = 1;
  private nextCartItemId = 1;
  private nextAddressId = 1;

  setScenario(scenario: DemoDataScenario): void {
    this.scenario.set(scenario);
  }

  reset(): void {
    this.scenario.set('normal');
    this.products.set([...MOCK_PRODUCTS]);
    this.categories.set([...MOCK_CATEGORIES]);
    this.cart.set(copyCart(MOCK_CART));
    this.addresses.set([...MOCK_ADDRESSES]);
    this.orders.set([...MOCK_ORDERS]);
    this.profile.set({ ...DEMO_USER });
    this.nextProductId = 1;
    this.nextCategoryId = 1;
    this.nextCartItemId = 1;
    this.nextAddressId = 1;
  }

  login(credentials: AuthCredentials): Observable<AuthUser> {
    if (
      credentials.email.trim().toLowerCase() !== DEMO_LOGIN_EMAIL ||
      credentials.password !== DEMO_LOGIN_PASSWORD
    ) {
      return throwError(
        () => new Error('Adresse e-mail ou mot de passe de démonstration invalide.'),
      );
    }

    return of({ ...this.profile() });
  }

  register(email: string): Observable<AuthUser> {
    const user = { ...this.profile(), email: email.trim(), updatedAt: new Date().toISOString() };
    this.profile.set(user);
    return of({ ...user });
  }

  getProfile(): Observable<AuthUser> {
    return this.read({ ...this.profile() });
  }

  getCustomerDashboard(): Observable<DemoCustomerDashboard> {
    return this.getOrderHistory(0, 5).pipe(
      map((orders) => ({
        profile: { ...this.profile() },
        addresses: this.addresses().map((address) => ({ ...address })),
        orders,
      })),
    );
  }

  updateProfile(email: string): Observable<AuthUser> {
    const user = { ...this.profile(), email, updatedAt: new Date().toISOString() };
    this.profile.set(user);
    return of({ ...user });
  }

  searchProducts(query: ProductQuery): Observable<PageResponse<Product>> {
    const normalizedQuery = query.q.trim().toLocaleLowerCase('fr');
    const products = this.products()
      .filter((product) => product.active)
      .filter(
        (product) =>
          !normalizedQuery ||
          `${product.name} ${product.description ?? ''} ${product.sku}`
            .toLocaleLowerCase('fr')
            .includes(normalizedQuery),
      )
      .filter((product) => !query.categoryId || product.categoryId === query.categoryId)
      .filter((product) => query.minPrice === null || product.price >= query.minPrice)
      .filter((product) => query.maxPrice === null || product.price <= query.maxPrice);

    products.sort((left, right) => compareProducts(left, right, query.sort));
    return this.readPage(products, query.page, query.size);
  }

  getProduct(id: string): Observable<Product> {
    const product = this.products().find((item) => item.id === id);
    return product
      ? this.read({ ...product })
      : throwError(() => new Error('Produit de démonstration introuvable.'));
  }

  createProduct(request: ProductRequest): Observable<Product> {
    const now = new Date().toISOString();
    const product: Product = {
      ...request,
      id: `demo-product-created-${this.nextProductId++}`,
      createdAt: now,
      updatedAt: now,
    };
    this.products.update((products) => [product, ...products]);
    return of({ ...product });
  }

  updateProduct(id: string, request: ProductRequest): Observable<Product> {
    const existing = this.products().find((product) => product.id === id);
    if (!existing) {
      return throwError(() => new Error('Produit de démonstration introuvable.'));
    }
    const updated = { ...existing, ...request, updatedAt: new Date().toISOString() };
    this.products.update((products) =>
      products.map((product) => (product.id === id ? updated : product)),
    );
    return of({ ...updated });
  }

  deleteProduct(id: string): Observable<void> {
    if (!this.products().some((product) => product.id === id)) {
      return throwError(() => new Error('Produit de démonstration introuvable.'));
    }
    this.products.update((products) => products.filter((product) => product.id !== id));
    this.cart.update((cart) =>
      makeCart(
        cart.items.filter((item) => item.productId !== id),
        cart,
      ),
    );
    return of(undefined);
  }

  listCategories(name = '', page = 0, size = 100): Observable<PageResponse<Category>> {
    const search = name.trim().toLocaleLowerCase('fr');
    const categories = this.categories()
      .filter((category) => !search || category.name.toLocaleLowerCase('fr').includes(search))
      .sort((left, right) => left.name.localeCompare(right.name, 'fr'));
    return this.readPage(categories, page, size);
  }

  getCategories(): Observable<Category[]> {
    return this.listCategories('', 0, Math.max(this.categories().length, 1)).pipe(
      map((page) => page.content),
    );
  }

  getCategory(id: string): Observable<Category> {
    const category = this.categories().find((item) => item.id === id);
    return category
      ? this.read({ ...category })
      : throwError(() => new Error('Catégorie de démonstration introuvable.'));
  }

  createCategory(request: CategoryRequest): Observable<Category> {
    const now = new Date().toISOString();
    const category: Category = {
      ...request,
      id: `demo-category-created-${this.nextCategoryId++}`,
      createdAt: now,
      updatedAt: now,
    };
    this.categories.update((categories) => [...categories, category]);
    return of({ ...category });
  }

  updateCategory(id: string, request: CategoryRequest): Observable<Category> {
    const existing = this.categories().find((category) => category.id === id);
    if (!existing) {
      return throwError(() => new Error('Catégorie de démonstration introuvable.'));
    }
    const updated = { ...existing, ...request, updatedAt: new Date().toISOString() };
    this.categories.update((categories) =>
      categories.map((category) => (category.id === id ? updated : category)),
    );
    return of({ ...updated });
  }

  deleteCategory(id: string): Observable<void> {
    if (!this.categories().some((category) => category.id === id)) {
      return throwError(() => new Error('Catégorie de démonstration introuvable.'));
    }
    if (this.products().some((product) => product.categoryId === id)) {
      return throwError(
        () => new Error('Cette catégorie est utilisée par des produits de démonstration.'),
      );
    }
    this.categories.update((categories) => categories.filter((category) => category.id !== id));
    return of(undefined);
  }

  getCart(): Observable<Cart> {
    return this.read(copyCart(this.cart()), makeCart([], this.cart()));
  }

  addCartItem(productId: string, quantity: number): Observable<Cart> {
    const product = this.products().find((item) => item.id === productId);
    if (!product || !product.active) {
      return throwError(() => new Error('Produit indisponible dans la démonstration.'));
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > product.stockQuantity) {
      return throwError(() => new Error('Quantité indisponible dans le stock de démonstration.'));
    }

    const cart = this.cart();
    const existing = cart.items.find((item) => item.productId === productId);
    if (existing && existing.quantity + quantity > product.stockQuantity) {
      return throwError(() => new Error('Quantité indisponible dans le stock de démonstration.'));
    }
    const nextItems = existing
      ? cart.items.map((item) =>
          item.productId === productId
            ? {
                ...item,
                quantity: item.quantity + quantity,
                lineTotal: Number((item.unitPrice * (item.quantity + quantity)).toFixed(2)),
              }
            : item,
        )
      : [
          ...cart.items,
          {
            id: `demo-cart-item-created-${this.nextCartItemId++}`,
            productId,
            productName: product.name,
            sku: product.sku,
            unitPrice: product.price,
            quantity,
            lineTotal: Number((product.price * quantity).toFixed(2)),
          },
        ];
    const updated = makeCart(nextItems, cart);
    this.cart.set(updated);
    return of(copyCart(updated));
  }

  updateCartItem(itemId: string, quantity: number): Observable<Cart> {
    const cart = this.cart();
    const item = cart.items.find((entry) => entry.id === itemId);
    const product = item && this.products().find((entry) => entry.id === item.productId);
    if (
      !item ||
      !product ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > product.stockQuantity
    ) {
      return throwError(() => new Error('Quantité indisponible dans le stock de démonstration.'));
    }
    const updated = makeCart(
      cart.items.map((entry) =>
        entry.id === itemId
          ? {
              ...entry,
              quantity,
              lineTotal: Number((entry.unitPrice * quantity).toFixed(2)),
            }
          : entry,
      ),
      cart,
    );
    this.cart.set(updated);
    return of(copyCart(updated));
  }

  removeCartItem(itemId: string): Observable<Cart> {
    const cart = this.cart();
    if (!cart.items.some((item) => item.id === itemId)) {
      return throwError(() => new Error('Article de démonstration introuvable.'));
    }
    const updated = makeCart(
      cart.items.filter((item) => item.id !== itemId),
      cart,
    );
    this.cart.set(updated);
    return of(copyCart(updated));
  }

  clearCart(): Observable<Cart> {
    const updated = makeCart([], this.cart());
    this.cart.set(updated);
    return of(copyCart(updated));
  }

  getAddresses(): Observable<Address[]> {
    return this.read(
      this.addresses().map((address) => ({ ...address })),
      [],
    );
  }

  createAddress(request: AddressRequest): Observable<Address> {
    const now = new Date().toISOString();
    const address: Address = {
      ...request,
      id: `demo-address-created-${this.nextAddressId++}`,
      createdAt: now,
      updatedAt: now,
    };
    this.addresses.update((addresses) =>
      request.defaultAddress
        ? [...addresses.map((entry) => ({ ...entry, defaultAddress: false })), address]
        : [...addresses, address],
    );
    return of({ ...address });
  }

  getOrderHistory(page = 0, size = 20): Observable<PageResponse<Order>> {
    const orders = [...this.orders()].sort((left, right) =>
      right.createdAt.localeCompare(left.createdAt),
    );
    return this.readPage(orders, page, size);
  }

  getAllOrders(size = 100): Observable<Order[]> {
    return this.read(this.orders().slice(0, size).map(copyOrder), []);
  }

  getOrder(id: string): Observable<Order> {
    const order = this.orders().find((item) => item.id === id);
    return order
      ? this.read(copyOrder(order))
      : throwError(() => new Error('Commande de démonstration introuvable.'));
  }

  getAdminSummary(): Observable<{ activeProductCount: number; categoryCount: number }> {
    return this.read(createDemoAdminSummary(this.products(), this.categories()), {
      activeProductCount: 0,
      categoryCount: 0,
    });
  }

  private read<T>(value: T, emptyValue?: T): Observable<T> {
    const scenario = this.scenario();
    if (scenario === 'error') {
      return throwError(() => new Error('Erreur simulée en mode démonstration.'));
    }
    const result = scenario === 'empty' && emptyValue !== undefined ? emptyValue : value;
    return scenario === 'loading' ? of(result).pipe(delay(1200)) : of(result);
  }

  private readPage<T>(
    items: readonly T[],
    page: number,
    size: number,
  ): Observable<PageResponse<T>> {
    const safeSize = Math.max(1, size);
    const totalPages = Math.ceil(items.length / safeSize);
    const result: PageResponse<T> = {
      content: items.slice(page * safeSize, (page + 1) * safeSize).map(copyValue),
      page,
      size: safeSize,
      totalElements: items.length,
      totalPages,
      last: page >= totalPages - 1,
    };
    const emptyResult: PageResponse<T> = {
      content: [],
      page,
      size: safeSize,
      totalElements: 0,
      totalPages: 0,
      last: true,
    };
    return this.read(result, emptyResult);
  }
}

function compareProducts(left: Product, right: Product, sort: ProductQuery['sort']): number {
  switch (sort) {
    case 'createdAt,desc':
      return right.createdAt.localeCompare(left.createdAt);
    case 'price,asc':
      return left.price - right.price;
    case 'price,desc':
      return right.price - left.price;
    case 'name,asc':
      return left.name.localeCompare(right.name, 'fr');
  }
}

function makeCart(items: Cart['items'], previous: Cart): Cart {
  return {
    ...previous,
    items: items.map((item) => ({ ...item })),
    total: Number(items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2)),
    updatedAt: new Date().toISOString(),
  };
}

function copyCart(cart: Cart): Cart {
  return { ...cart, items: cart.items.map((item) => ({ ...item })) };
}

function copyOrder(order: Order): Order {
  return { ...order, items: order.items.map((item) => ({ ...item })) };
}

function copyValue<T>(value: T): T {
  return value && typeof value === 'object' ? ({ ...value } as T) : value;
}
