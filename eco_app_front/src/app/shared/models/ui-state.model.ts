export interface EmptyStateConfig {
  title: string;
  message: string;
}

export interface ErrorStateConfig {
  title: string;
  message: string;
  retryLabel?: string;
}

export interface ConfirmDialogConfig {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
}

export interface PaginationState {
  currentPage: number;
  pageSize: number;
  totalItems: number;
}

export interface TableColumn<T> {
  key: keyof T;
  label: string;
  sortable?: boolean;
}
