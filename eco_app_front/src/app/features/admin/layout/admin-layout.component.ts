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
  selector: 'app-admin-layout',
  standalone: true,
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.css',
})
export class AdminLayoutComponent implements OnInit {
  protected readonly collapsed = signal(false);
  protected readonly mobileOpen = signal(false);
  protected readonly breadcrumbs = signal<{ label: string; route: string }[]>([]);
  protected readonly navigationItems: readonly NavigationItem[] = [
    { label: 'Tableau de bord', route: '/admin/dashboard' },
    { label: 'Produits', route: '/admin/products' },
    { label: 'Catégories', route: '/admin/categories' },
    { label: 'Commandes', route: '/admin/orders' },
    { label: 'Utilisateurs et rôles', route: '/admin/users' },
    { label: 'Marques', route: '/admin/brands' },
    { label: 'Variantes et attributs', route: '/admin/variants' },
    { label: 'Stocks et entrepôts', route: '/admin/inventory' },
    { label: 'Promotions et coupons', route: '/admin/promotions' },
    { label: 'Vendeurs', route: '/admin/sellers' },
    { label: 'Retours et remboursements', route: '/admin/returns' },
    { label: 'Reporting', route: '/admin/reports' },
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

    segments.forEach((segment, index) => {
      path += `/${segment}`;
      const previous = segments[index - 1];
      let label = breadcrumbLabels[segment] ?? segment;

      if (segment === 'new') {
        label = previous === 'products' ? 'Nouveau produit' : 'Nouvelle catégorie';
      } else if (segment === 'edit') {
        label = 'Modification';
      } else if (uuidPattern.test(segment)) {
        label = 'Détail';
      }

      items.push({
        label,
        route: segment === 'admin' ? '/admin/dashboard' : path,
      });
    });

    this.breadcrumbs.set(items);
  }
}

const breadcrumbLabels: Record<string, string> = {
  admin: 'Administration',
  dashboard: 'Tableau de bord',
  products: 'Produits',
  categories: 'Catégories',
  orders: 'Commandes',
  users: 'Utilisateurs et rôles',
  brands: 'Marques',
  variants: 'Variantes et attributs',
  inventory: 'Stocks et entrepôts',
  promotions: 'Promotions et coupons',
  sellers: 'Vendeurs',
  returns: 'Retours et remboursements',
  reports: 'Reporting',
};

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
