import { Component, input, output } from '@angular/core';
import { ErrorStateConfig } from '../../models/ui-state.model';

@Component({
  selector: 'app-error-state',
  standalone: true,
  templateUrl: './error-state.component.html',
})
export class ErrorStateComponent {
  readonly config = input.required<ErrorStateConfig>();
  readonly retryRequested = output<void>();
}
