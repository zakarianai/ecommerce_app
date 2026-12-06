import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-admin-capability-page',
  standalone: true,
  templateUrl: './admin-capability-page.component.html',
  styleUrl: './admin-capability-page.component.css',
})
export class AdminCapabilityPageComponent {
  protected readonly title: string;
  protected readonly message: string;

  constructor() {
    const data = inject(ActivatedRoute).snapshot.data;
    this.title = typeof data['title'] === 'string' ? data['title'] : 'Fonctionnalité indisponible';
    this.message =
      typeof data['description'] === 'string'
        ? data['description']
        : 'Aucun endpoint backend vérifié ne permet cette opération.';
  }
}
