import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FooterComponent } from '../../../shared/components/footer/footer.component';
import { HeaderComponent } from '../../../shared/components/header/header.component';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SessionMenuComponent } from '../../../shared/components/session-menu/session-menu.component';
import { NavigationItem } from '../../../shared/models/navigation-item.model';

@Component({
  imports: [FooterComponent, HeaderComponent, NavbarComponent, RouterOutlet, SessionMenuComponent],
  selector: 'app-storefront-layout',
  standalone: true,
  templateUrl: './storefront-layout.component.html',
})
export class StorefrontLayoutComponent {
  protected readonly navigationItems: readonly NavigationItem[] = [
    { label: 'Accueil', route: '/' },
    { label: 'Catalogue', route: '/products' },
    { label: 'Panier', route: '/cart' },
    { label: 'Mon compte', route: '/account' },
  ];
}
