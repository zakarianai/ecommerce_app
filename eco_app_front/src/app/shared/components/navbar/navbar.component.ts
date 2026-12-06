import { Component, input, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NavigationItem } from '../../models/navigation-item.model';

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-navbar',
  standalone: true,
  templateUrl: './navbar.component.html',
})
export class NavbarComponent {
  readonly items = input.required<readonly NavigationItem[]>();
  readonly label = input('Navigation principale');
  protected readonly mobileOpen = signal(false);

  protected toggleMobileMenu(): void {
    this.mobileOpen.update((open) => !open);
  }

  protected closeMobileMenu(): void {
    this.mobileOpen.set(false);
  }
}
