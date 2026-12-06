import { expect, test, type Page } from '@playwright/test';
import { DEMO_LOGIN_EMAIL, DEMO_LOGIN_PASSWORD } from '../src/app/demo-data/mock-users';
import { DEMO_ROUTE_CATALOG } from '../src/app/demo-data/demo-route-catalog';

test('browses the storefront, filters products, signs in, and updates the local cart', async ({
  page,
}) => {
  const apiRequests = captureApiRequests(page);
  await page.goto('/demo');
  await expect(page.getByRole('heading', { name: 'Visitez toute l’application.' })).toBeVisible();
  await page.getByRole('link', { name: 'Commencer par la boutique' }).click();
  await expect(page.getByRole('heading', { name: 'ECO APP' })).toBeVisible();
  await expect(page.locator('.category-card')).toHaveCount(6);

  await page.getByRole('link', { name: 'Catalogue', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Rechercher' }).fill('gourde');
  await expect(page).toHaveURL(/q=gourde/);
  await expect(page.locator('app-product-card')).toHaveCount(2);
  await page.getByLabel('Rechercher').fill('');
  await page.getByLabel('Catégorie').selectOption({ label: 'Réutilisable' });
  await expect(page).toHaveURL(/categoryId=demo-category-reuse/);
  await page.getByLabel('Catégorie').selectOption('');
  await page.getByLabel('Trier par').selectOption('price,asc');
  await expect(page).toHaveURL(/sort=price%2Casc|sort=price,asc/);

  await page.goto('/products/demo-product-01');
  await expect(page.getByRole('heading', { name: 'Gourde inox 500 ml' })).toBeVisible();
  await expect(page.locator('.product-gallery__main img')).toHaveAttribute(
    'src',
    '/demo/products/reuse.svg',
  );
  await expect
    .poll(() =>
      page
        .locator('.product-gallery__main img')
        .evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0);

  await page.getByRole('link', { name: /Connectez-vous pour ajouter au panier/ }).click();
  await page.getByRole('button', { name: 'Remplir le compte démo' }).click();
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('heading', { name: 'Connexion réussie' })).toBeVisible();
  await page.getByRole('link', { name: 'Continuer' }).click();
  await page.getByRole('button', { name: 'Ajouter au panier' }).click();
  await expect(page.locator('app-product-detail-page [role="status"]')).toContainText(
    'unité ajoutée au panier',
  );
  await page.getByRole('link', { name: 'Voir le panier' }).click();
  await expect(page.getByRole('heading', { name: 'Mon panier' })).toBeVisible();

  const itemName = 'Gourde inox 500 ml';
  await page.getByRole('button', { name: `Augmenter la quantité de ${itemName}` }).click();
  await expect(page.locator('.cart-item').filter({ hasText: itemName })).toContainText('3');
  await page.getByRole('button', { name: `Supprimer ${itemName}` }).click();
  await expect(page.locator('.cart-item').filter({ hasText: itemName })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Continuer le checkout' })).toBeEnabled();
  expect(apiRequests).toEqual([]);
});

test('runs local auth, customer forms, orders, checkout, and unavailable account states', async ({
  page,
}) => {
  const apiRequests = captureApiRequests(page);
  await page.goto('/login');
  await page.getByLabel('Adresse e-mail').fill(DEMO_LOGIN_EMAIL);
  await page.getByLabel('Mot de passe', { exact: true }).fill('wrong-demo-password');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('alert')).toContainText('invalide');

  await page.getByRole('button', { name: 'Remplir le compte démo' }).click();
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await page.getByRole('link', { name: 'Continuer' }).click();
  await expect(page.getByRole('heading', { name: 'Mon compte' })).toBeVisible();
  await expect(page.getByText(DEMO_LOGIN_EMAIL)).toBeVisible();

  await page.goto('/account/profile');
  await expect(page.getByLabel('Adresse e-mail')).toHaveValue(DEMO_LOGIN_EMAIL);
  await page.getByLabel('Adresse e-mail').fill('camille.demo@ecoapp.local');
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.locator('main [role="status"]')).toContainText('mise à jour');

  await page.goto('/account/addresses');
  await expect(page.getByText('12 rue des Lilas')).toBeVisible();
  await page.getByLabel('Nom du destinataire').fill('Camille Martin');
  await page.getByLabel('Adresse', { exact: true }).fill('8 rue Démo');
  await page.getByLabel('Ville').fill('Lyon');
  await page.getByLabel('Code postal').fill('69003');
  await page.getByRole('button', { name: 'Ajouter cette adresse' }).click();
  await expect(page.locator('main [role="status"]')).toContainText('ajoutée');

  await page.goto('/account/orders');
  await expect(page.getByText('DEMO-2026-001')).toBeVisible();
  await page.goto('/account/orders/demo-order-01');
  await expect(page.getByText('DEMO-2026-001')).toBeVisible();
  await page.goto('/orders/demo-order-01/confirmation');
  await expect(page.getByText('DEMO-2026-001')).toBeVisible();

  await page.goto('/cart');
  await page.getByRole('button', { name: 'Continuer le checkout' }).click();
  await page.goto('/checkout');
  await expect(page.getByRole('heading', { name: 'Adresse de livraison' })).toBeVisible();
  await expect(
    page.getByText(/Disponibilité du catalogue de démonstration vérifiée/),
  ).toBeVisible();
  await expect(page.getByText(/Paiement indisponible/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Créer.*commande|Payer/ })).toHaveCount(0);

  await page.goto('/account/wishlist');
  await expect(page.getByText(/Favoris indisponibles/)).toBeVisible();
  await page.goto('/account/reviews');
  await expect(page.getByText(/Avis indisponibles/)).toBeVisible();
  await page.goto('/account/settings');
  await expect(page.getByRole('heading', { name: 'Paramètres du compte' })).toBeVisible();
  expect(apiRequests).toEqual([]);
});

test('runs local administration forms and catalog management without backend writes', async ({
  page,
}) => {
  const apiRequests = captureApiRequests(page);
  await page.goto('/admin/dashboard');
  await expect(page.getByText('36', { exact: true })).toBeVisible();
  await expect(page.getByText('6', { exact: true })).toBeVisible();

  await page.goto('/admin/products');
  await expect(page.getByText('Gourde inox 500 ml')).toBeVisible();
  await page.goto('/admin/products/demo-product-01');
  await expect(page.getByRole('heading', { name: 'Gourde inox 500 ml' })).toBeVisible();
  await page.goto('/admin/products/demo-product-01/edit');
  await expect(page.getByLabel('Nom')).toHaveValue('Gourde inox 500 ml');
  await page.getByLabel('Nom').fill('Gourde inox 500 ml démo modifiée');
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.locator('main [role="status"]')).toContainText('mise à jour');

  await page.goto('/admin/products/new');
  await page.getByLabel('SKU').fill('ECO-DEMO-NEW');
  await page.getByLabel('Nom').fill('Produit créé en démo');
  await page.getByLabel('Slug').fill('produit-cree-en-demo');
  await page.getByLabel('Prix (nombre décimal, sans devise)').fill('12.50');
  await page.getByLabel('Quantité en stock').fill('9');
  await page.getByLabel('Catégorie').selectOption('demo-category-reuse');
  await page.getByRole('button', { name: 'Créer un produit' }).click();
  await expect(page.locator('main [role="status"]')).toContainText('créé');

  await page.goto('/admin/categories');
  await expect(page.getByText('Réutilisable')).toBeVisible();
  await page.goto('/admin/categories/demo-category-reuse');
  await expect(page.getByRole('heading', { name: 'Réutilisable' })).toBeVisible();
  await page.goto('/admin/categories/demo-category-reuse/edit');
  await expect(page.getByLabel('Nom')).toHaveValue('Réutilisable');
  await page.getByLabel('Nom').fill('Réutilisable modifiée');
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.locator('main [role="status"]')).toContainText('mise à jour');

  await page.goto('/admin/categories/new');
  await page.getByLabel('Nom').fill('Accessoires démo');
  await page.getByLabel('Slug').fill('accessoires-demo');
  await page.getByLabel('Description').fill('Catégorie créée uniquement en mémoire.');
  await page.getByRole('button', { name: 'Créer la catégorie' }).click();
  await expect(page.locator('main [role="status"]')).toContainText('créée');
  expect(apiRequests).toEqual([]);
});

test('opens every inventoried route without a blank screen or JavaScript exception', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const apiRequests = captureApiRequests(page);
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  for (const entry of DEMO_ROUTE_CATALOG) {
    if (!entry.path) {
      continue;
    }
    await page.goto(entry.path);
    await expect
      .poll(() =>
        page.locator('app-root').evaluate((root) => (root.textContent ?? '').trim().length),
      )
      .toBeGreaterThan(0);
  }

  await expect(page.locator('app-demo-toolbar')).toContainText('données locales uniquement');
  await expect(page.getByRole('button', { name: 'Recommencer' })).toBeVisible();
  expect(pageErrors).toEqual([]);
  expect(apiRequests).toEqual([]);
});

test('exposes empty, loading, and error states from the demo controls', async ({ page }) => {
  const apiRequests = captureApiRequests(page);
  await page.goto('/demo');
  const statePicker = page.getByLabel('Choisir un état de démonstration');

  await statePicker.selectOption('empty');
  await page.getByRole('link', { name: 'Catalogue et filtres' }).click();
  await expect(page.getByRole('heading', { name: 'Aucun produit trouvé' })).toBeVisible();

  await statePicker.selectOption('error');
  await page.getByRole('link', { name: 'Parcours des pages' }).click();
  await page.getByRole('link', { name: 'Catalogue et filtres' }).click();
  await expect(page.getByRole('heading', { name: 'Catalogue indisponible' })).toBeVisible();

  await statePicker.selectOption('loading');
  await page.getByRole('link', { name: 'Parcours des pages' }).click();
  await page.getByRole('link', { name: 'Catalogue et filtres' }).click();
  await expect(page.locator('main [role="status"]')).toContainText('Chargement');
  await expect(page.getByRole('heading', { name: 'Aucun produit trouvé' })).toBeVisible({
    timeout: 5000,
  });
  expect(apiRequests).toEqual([]);
});

function captureApiRequests(page: Page): string[] {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/api/v1/')) {
      requests.push(request.url());
    }
  });
  return requests;
}
