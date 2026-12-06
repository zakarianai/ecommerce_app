import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, startWith } from 'rxjs';
import { FooterComponent } from '../../../shared/components/footer/footer.component';
import { HeaderComponent } from '../../../shared/components/header/header.component';
import { SessionMenuComponent } from '../../../shared/components/session-menu/session-menu.component';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';
import { NavigationItem } from '../../../shared/models/navigation-item.model';

@Component({
  imports: [
    FooterComponent,
    HeaderComponent,
    RouterLink,
    RouterOutlet,
    SessionMenuComponent,
    SidebarComponent,
  ],
  selector: 'app-vendor-layout',
  standalone: true,
  templateUrl: './vendor-layout.component.html',
  styleUrl: './vendor-layout.component.css',
})
export class VendorLayoutComponent implements OnInit {
  protected readonly collapsed = signal(false);
  protected readonly mobileOpen = signal(false);
  protected readonly breadcrumbs = signal<{ label: string; route: string }[]>([]);
  protected readonly navigationItems: readonly NavigationItem[] = [
    { label: 'Tableau de bord', route: '/vendor/dashboard' },
    { label: 'Produits', route: '/vendor/products' },
    { label: 'Commandes', route: '/vendor/orders' },
    { label: 'Stocks', route: '/vendor/inventory' },
    { label: 'Ventes', route: '/vendor/sales' },
    { label: 'Commissions et reversements', route: '/vendor/commissions' },
    { label: 'Retours', route: '/vendor/returns' },
    { label: 'Profil vendeur', route: '/vendor/profile' },
    { label: 'Paramètres', route: '/vendor/settings' },
  ];
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.updateBreadcrumbs();
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        startWith(null),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.updateBreadcrumbs());
  }

  protected toggleCollapsed(): void {
    this.collapsed.update((value) => !value);
  }

  protected openMobileNavigation(): void {
    this.collapsed.set(false);
    this.mobileOpen.set(true);
  }

  protected closeMobileNavigation(): void {
    this.mobileOpen.set(false);
  }

  private updateBreadcrumbs(): void {
    const segments = (this.router.url.split('?')[0] ?? '')
      .split('/')
      .filter((segment) => segment.length > 0);
    const items: { label: string; route: string }[] = [];
    let path = '';

    segments.forEach((segment) => {
      path += `/${segment}`;
      items.push({
        label: vendorBreadcrumbLabels[segment] ?? segment,
        route: segment === 'vendor' ? '/vendor/dashboard' : path,
      });
    });

    this.breadcrumbs.set(items);
  }
}

const vendorBreadcrumbLabels: Record<string, string> = {
  vendor: 'Espace vendeur',
  dashboard: 'Tableau de bord',
  products: 'Produits',
  orders: 'Commandes',
  inventory: 'Stocks',
  sales: 'Ventes',
  commissions: 'Commissions et reversements',
  returns: 'Retours',
  profile: 'Profil vendeur',
  settings: 'Paramètres',
};
