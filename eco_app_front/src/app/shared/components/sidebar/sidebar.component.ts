import { Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NavigationItem } from '../../models/navigation-item.model';

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-sidebar',
  standalone: true,
  templateUrl: './sidebar.component.html',
})
export class SidebarComponent {
  readonly items = input.required<readonly NavigationItem[]>();
  readonly label = input('Navigation de l’espace');
  readonly orientation = input<'adaptive' | 'horizontal' | 'vertical'>('horizontal');
  readonly compact = input(false);
}
