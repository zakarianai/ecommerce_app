import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FooterComponent } from '../../../shared/components/footer/footer.component';
import { HeaderComponent } from '../../../shared/components/header/header.component';
import { SessionMenuComponent } from '../../../shared/components/session-menu/session-menu.component';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';
import { NavigationItem } from '../../../shared/models/navigation-item.model';

@Component({
  imports: [FooterComponent, HeaderComponent, RouterOutlet, SessionMenuComponent, SidebarComponent],
  selector: 'app-customer-account-layout',
  standalone: true,
  templateUrl: './customer-account-layout.component.html',
  styleUrl: './customer-account-layout.component.css',
})
export class CustomerAccountLayoutComponent {
  protected readonly navigationItems: readonly NavigationItem[] = [
    { label: 'Vue d’ensemble', route: '/account' },
    { label: 'Profil', route: '/account/profile' },
    { label: 'Adresses', route: '/account/addresses' },
    { label: 'Commandes', route: '/account/orders' },
    { label: 'Favoris', route: '/account/wishlist' },
    { label: 'Avis', route: '/account/reviews' },
    { label: 'Paramètres', route: '/account/settings' },
  ];
}
