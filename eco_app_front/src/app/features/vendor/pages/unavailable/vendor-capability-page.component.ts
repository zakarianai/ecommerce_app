import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-vendor-capability-page',
  standalone: true,
  templateUrl: './vendor-capability-page.component.html',
  styleUrl: './vendor-capability-page.component.css',
})
export class VendorCapabilityPageComponent {
  protected readonly title: string;
  protected readonly message: string;

  constructor() {
    const data = inject(ActivatedRoute).snapshot.data;
    this.title = typeof data['title'] === 'string' ? data['title'] : 'Fonctionnalité indisponible';
    this.message =
      typeof data['description'] === 'string'
        ? data['description']
        : 'Aucun endpoint vendeur vérifié ne permet cette opération.';
  }
}
