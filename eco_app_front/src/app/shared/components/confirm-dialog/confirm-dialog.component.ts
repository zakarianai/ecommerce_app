import { Component, effect, ElementRef, input, output, viewChild } from '@angular/core';
import { ConfirmDialogConfig } from '../../models/ui-state.model';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  templateUrl: './confirm-dialog.component.html',
})
export class ConfirmDialogComponent {
  readonly config = input.required<ConfirmDialogConfig>();
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  private readonly dialogElement = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly syncOpenState = effect(() => {
    const dialog = this.dialogElement()?.nativeElement;
    if (!dialog) {
      return;
    }

    if (this.config().open && !dialog.open) {
      dialog.showModal();
    } else if (!this.config().open && dialog.open) {
      dialog.close();
    }
  });

  protected handleCancel(event: Event): void {
    event.preventDefault();
    this.cancelled.emit();
  }
}
