import { Component, input } from '@angular/core';
import { EmptyStateConfig } from '../../models/ui-state.model';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  templateUrl: './empty-state.component.html',
})
export class EmptyStateComponent {
  readonly config = input.required<EmptyStateConfig>();
}
