export interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  stockQuantity: number;
  active: boolean;
  categoryId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductRequest {
  sku: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  stockQuantity: number;
  active: boolean;
  categoryId: string;
}

export interface CategoryRequest {
  name: string;
  slug: string;
  description: string | null;
}

export type ProductSort = 'createdAt,desc' | 'price,asc' | 'price,desc' | 'name,asc';

export const PRODUCT_SORT_OPTIONS: readonly { value: ProductSort; label: string }[] = [
  { value: 'createdAt,desc', label: 'Nouveautés' },
  { value: 'price,asc', label: 'Prix croissant' },
  { value: 'price,desc', label: 'Prix décroissant' },
  { value: 'name,asc', label: 'Nom : A à Z' },
];

export interface ProductFilterValues {
  q: string;
  categoryId: string;
  minPrice: number | null;
  maxPrice: number | null;
  sort: ProductSort;
}

export interface ProductQuery extends ProductFilterValues {
  page: number;
  size: number;
}
