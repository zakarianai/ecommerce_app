import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'demo',
    title: 'Parcours de démonstration | EcoApp',
    loadComponent: () =>
      import('./features/demo/demo-home-page.component').then(
        (component) => component.DemoHomePageComponent,
      ),
  },
  {
    path: 'login',
    title: 'Connexion | EcoApp',
    loadComponent: () =>
      import('./features/auth/pages/login/login-page.component').then(
        (component) => component.LoginPageComponent,
      ),
  },
  {
    path: 'register',
    title: 'Créer un compte | EcoApp',
    loadComponent: () =>
      import('./features/auth/pages/register/register-page.component').then(
        (component) => component.RegisterPageComponent,
      ),
  },
  {
    path: 'forbidden',
    title: 'Accès refusé | EcoApp',
    loadComponent: () =>
      import('./features/auth/pages/forbidden/forbidden-page.component').then(
        (component) => component.ForbiddenPageComponent,
      ),
  },
  {
    path: 'admin',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/admin/layout/admin-layout.component').then(
        (component) => component.AdminLayoutComponent,
      ),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/admin/pages/dashboard/admin-dashboard-page.component').then(
            (component) => component.AdminDashboardPageComponent,
          ),
      },
      {
        path: 'products/new',
        loadComponent: () =>
          import('./features/admin/pages/products/admin-product-form-page.component').then(
            (component) => component.AdminProductFormPageComponent,
          ),
      },
      {
        path: 'products/:id/edit',
        loadComponent: () =>
          import('./features/admin/pages/products/admin-product-form-page.component').then(
            (component) => component.AdminProductFormPageComponent,
          ),
      },
      {
        path: 'products/:id',
        loadComponent: () =>
          import('./features/admin/pages/products/admin-product-detail-page.component').then(
            (component) => component.AdminProductDetailPageComponent,
          ),
      },
      {
        path: 'products',
        loadComponent: () =>
          import('./features/admin/pages/products/admin-products-page.component').then(
            (component) => component.AdminProductsPageComponent,
          ),
      },
      {
        path: 'categories/new',
        loadComponent: () =>
          import('./features/admin/pages/categories/admin-category-form-page.component').then(
            (component) => component.AdminCategoryFormPageComponent,
          ),
      },
      {
        path: 'categories/:id/edit',
        loadComponent: () =>
          import('./features/admin/pages/categories/admin-category-form-page.component').then(
            (component) => component.AdminCategoryFormPageComponent,
          ),
      },
      {
        path: 'categories/:id',
        loadComponent: () =>
          import('./features/admin/pages/categories/admin-category-detail-page.component').then(
            (component) => component.AdminCategoryDetailPageComponent,
          ),
      },
      {
        path: 'categories',
        loadComponent: () =>
          import('./features/admin/pages/categories/admin-categories-page.component').then(
            (component) => component.AdminCategoriesPageComponent,
          ),
      },
      ...[
        {
          path: 'orders',
          title: 'Commandes',
          description:
            'Le backend expose uniquement l’historique des commandes de l’utilisateur connecté et une mise à jour de statut réservée à ADMIN. Aucune liste ni aucun détail de commande administrateur n’est disponible.',
        },
        {
          path: 'users',
          title: 'Clients, utilisateurs et rôles',
          description:
            'Le backend ne fournit que la lecture et la mise à jour du profil courant. Il ne publie aucune API de gestion des clients, des rôles ou des permissions.',
        },
        {
          path: 'brands',
          title: 'Marques',
          description: 'Swagger ne publie aucun endpoint ni DTO de gestion des marques.',
        },
        {
          path: 'variants',
          title: 'Variantes et attributs',
          description:
            'Swagger ne publie aucun endpoint ni DTO de gestion des variantes ou attributs.',
        },
        {
          path: 'inventory',
          title: 'Stocks et entrepôts',
          description:
            'Aucune API de gestion des stocks ou entrepôts n’est publiée. Le stock produit ne peut être modifié que via le DTO produit.',
        },
        {
          path: 'promotions',
          title: 'Promotions et coupons',
          description: 'Swagger ne publie aucun endpoint ni DTO de promotions ou coupons.',
        },
        {
          path: 'sellers',
          title: 'Vendeurs',
          description: 'Le backend ne publie aucune API de gestion des vendeurs.',
        },
        {
          path: 'returns',
          title: 'Retours et remboursements',
          description: 'Swagger ne publie aucun endpoint de retour ou de remboursement.',
        },
        {
          path: 'reports',
          title: 'Reporting et exports',
          description:
            'Le backend ne publie aucun endpoint de reporting ou d’export et ne fournit pas de statistiques agrégées.',
        },
      ].map(({ path, title, description }) => ({
        path,
        loadComponent: () =>
          import('./features/admin/pages/unavailable/admin-capability-page.component').then(
            (component) => component.AdminCapabilityPageComponent,
          ),
        data: { title, description },
      })),
    ],
  },
  {
    path: 'vendor',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/vendor/layout/vendor-layout.component').then(
        (component) => component.VendorLayoutComponent,
      ),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/vendor/pages/dashboard/vendor-dashboard-page.component').then(
            (component) => component.VendorDashboardPageComponent,
          ),
      },
      ...[
        {
          path: 'products',
          title: 'Produits vendeur',
          description:
            'Le backend ne fournit aucune API de produits par vendeur. GET /api/v1/products n’est pas limité au propriétaire et les créations/modifications/suppressions catalogue sont réservées à ADMIN.',
        },
        {
          path: 'orders',
          title: 'Commandes vendeur',
          description:
            'GET /api/v1/orders retourne les commandes du compte connecté, pas celles d’un vendeur. Aucun endpoint vendeur de commandes ou de lignes de commande n’est publié.',
        },
        {
          path: 'inventory',
          title: 'Stocks vendeur',
          description:
            'Aucun endpoint vendeur de stock ou d’entrepôt n’est publié. Le stock produit générique ne constitue pas un contrat de propriété vendeur.',
        },
        {
          path: 'sales',
          title: 'Statistiques de ventes',
          description:
            'Le backend ne fournit pas de rapports ou de statistiques de ventes agrégés par vendeur.',
        },
        {
          path: 'commissions',
          title: 'Commissions et reversements',
          description:
            'Aucun endpoint, DTO ou règle de calcul de commissions et de reversements n’est publié.',
        },
        {
          path: 'returns',
          title: 'Retours vendeur',
          description:
            'Le backend ne publie pas d’API de retours ou de remboursements rattachés aux commandes d’un vendeur.',
        },
        {
          path: 'profile',
          title: 'Profil vendeur',
          description:
            'L’API actuelle expose uniquement le profil de l’utilisateur connecté (e-mail); aucune fiche vendeur, statut vendeur ou permission n’est retourné.',
        },
        {
          path: 'settings',
          title: 'Paramètres vendeur',
          description:
            'Aucun endpoint de paramètres vendeur ou de gestion des permissions n’est publié. Les réponses d’authentification ne contiennent pas le rôle.',
        },
      ].map(({ path, title, description }) => ({
        path,
        loadComponent: () =>
          import('./features/vendor/pages/unavailable/vendor-capability-page.component').then(
            (component) => component.VendorCapabilityPageComponent,
          ),
        data: { title, description },
      })),
    ],
  },
  {
    path: 'account',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/customer/layout/customer-account-layout.component').then(
        (component) => component.CustomerAccountLayoutComponent,
      ),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'EcoApp — Boutique en ligne',
        loadComponent: () =>
          import('./features/customer/pages/dashboard/customer-dashboard-page.component').then(
            (component) => component.CustomerDashboardPageComponent,
          ),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/customer/pages/profile/customer-profile-page.component').then(
            (component) => component.CustomerProfilePageComponent,
          ),
      },
      {
        path: 'addresses',
        loadComponent: () =>
          import('./features/customer/pages/addresses/customer-addresses-page.component').then(
            (component) => component.CustomerAddressesPageComponent,
          ),
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./features/customer/pages/orders/customer-orders-page.component').then(
            (component) => component.CustomerOrdersPageComponent,
          ),
      },
      {
        path: 'orders/:id',
        loadComponent: () =>
          import('./features/storefront/pages/order-confirmation/order-confirmation-page.component').then(
            (component) => component.OrderConfirmationPageComponent,
          ),
      },
      {
        path: 'wishlist',
        loadComponent: () =>
          import('./features/customer/pages/unavailable-feature/unavailable-account-feature-page.component').then(
            (component) => component.UnavailableAccountFeaturePageComponent,
          ),
        data: {
          title: 'Favoris indisponibles',
          message:
            'L’API actuelle ne fournit aucun endpoint de favoris. Aucun favori ne sera simulé ni stocké uniquement dans ce navigateur.',
        },
      },
      {
        path: 'reviews',
        loadComponent: () =>
          import('./features/customer/pages/unavailable-feature/unavailable-account-feature-page.component').then(
            (component) => component.UnavailableAccountFeaturePageComponent,
          ),
        data: {
          title: 'Avis indisponibles',
          message:
            'L’API actuelle ne fournit aucun endpoint d’avis ni de règles de soumission. Aucun avis ne peut être envoyé depuis cet espace.',
        },
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/customer/pages/settings/customer-settings-page.component').then(
            (component) => component.CustomerSettingsPageComponent,
          ),
      },
    ],
  },
  {
    path: '',
    loadComponent: () =>
      import('./features/storefront/layout/storefront-layout.component').then(
        (component) => component.StorefrontLayoutComponent,
      ),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/storefront/pages/home/home-page.component').then(
            (component) => component.HomePageComponent,
          ),
      },
      {
        path: 'products/:id',
        title: 'Produit | EcoApp',
        loadComponent: () =>
          import('./features/storefront/pages/product-detail/product-detail-page.component').then(
            (component) => component.ProductDetailPageComponent,
          ),
      },
      {
        path: 'products',
        title: 'Catalogue produits | EcoApp',
        loadComponent: () =>
          import('./features/storefront/pages/catalog/catalog-page.component').then(
            (component) => component.CatalogPageComponent,
          ),
      },
      {
        path: 'cart',
        title: 'Mon panier | EcoApp',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/storefront/pages/cart/cart-page.component').then(
            (component) => component.CartPageComponent,
          ),
      },
      {
        path: 'checkout',
        title: 'Finaliser ma commande | EcoApp',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/storefront/pages/checkout/checkout-page.component').then(
            (component) => component.CheckoutPageComponent,
          ),
      },
      {
        path: 'orders/:id/confirmation',
        title: 'Détails de commande | EcoApp',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/storefront/pages/order-confirmation/order-confirmation-page.component').then(
            (component) => component.OrderConfirmationPageComponent,
          ),
      },
    ],
  },
  {
    path: '**',
    title: 'Page introuvable | EcoApp',
    loadComponent: () =>
      import('./shared/components/placeholder-page/placeholder-page.component').then(
        (component) => component.PlaceholderPageComponent,
      ),
    data: {
      title: 'Page introuvable',
      description: 'La page demandée n’existe pas.',
    },
  },
];
