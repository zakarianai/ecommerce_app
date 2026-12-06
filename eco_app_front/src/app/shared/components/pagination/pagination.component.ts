import { Component, computed, input, output } from '@angular/core';
import { PaginationState } from '../../models/ui-state.model';

@Component({
  selector: 'app-pagination',
  standalone: true,
  templateUrl: './pagination.component.html',
})
export class PaginationComponent {
  readonly pagination = input.required<PaginationState>();
  readonly pageChange = output<number>();
  protected readonly totalPages = computed(() => {
    const { pageSize, totalItems } = this.pagination();
    return pageSize > 0 && totalItems > 0 ? Math.ceil(totalItems / pageSize) : 0;
  });
}
