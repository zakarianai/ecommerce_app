import { Component, input } from '@angular/core';

@Component({
  selector: 'app-placeholder-page',
  standalone: true,
  templateUrl: './placeholder-page.component.html',
})
export class PlaceholderPageComponent {
  readonly title = input.required<string>();
  readonly description = input.required<string>();
}
