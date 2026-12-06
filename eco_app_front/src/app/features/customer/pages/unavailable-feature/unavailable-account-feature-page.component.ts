import { Component, inject } from '@angular/core';
import { RouterLink, ActivatedRoute } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-unavailable-account-feature-page',
  standalone: true,
  templateUrl: './unavailable-account-feature-page.component.html',
  styleUrl: './unavailable-account-feature-page.component.css',
})
export class UnavailableAccountFeaturePageComponent {
  protected readonly title = String(inject(ActivatedRoute).snapshot.data['title'] ?? '');
  protected readonly message = String(inject(ActivatedRoute).snapshot.data['message'] ?? '');
}
