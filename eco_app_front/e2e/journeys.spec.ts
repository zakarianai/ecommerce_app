import { expect, test, type Page } from '@playwright/test';

const user = {
  id: '2b08bca4-8513-4f13-9092-113c6c47f9e1',
  email: 'buyer@example.com',
  password: 'StrongPassword123',
  enabled: true,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};
const authResponse = {
  tokenType: 'Bearer' as const,
  accessToken: 'e2e-access-token',
  refreshToken: 'e2e-refresh-token',
  expiresIn: 3600,
  user,
};
const category = {
  id: '4f424b3d-5e4d-40ac-9fbc-9c2f38319f1e',
  name: 'Outdoor',
  slug: 'outdoor',
  description: null,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
};
const product = {
  id: 'c70bfe8c-774a-4f4f-9f8d-4c613b74ac95',
  sku: 'ECO-100',
  name: 'Trail bottle',
  slug: 'trail-bottle',
  description: 'Reusable steel bottle.',
  price: 19.9,
  stockQuantity: 5,
  active: true,
  categoryId: category.id,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
};
const savedAddress = {
  id: 'address-1',
  label: 'Maison',
  recipientName: 'Buyer Example',
  phoneNumber: null,
  addressLine1: '1 rue des Tests',
  addressLine2: null,
  city: 'Paris',
  region: null,
  postalCode: '75001',
  countryCode: 'FR',
  defaultAddress: true,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
};

test('registers, accesses the account, logs in, and logs out', async ({ page }) => {
  await page.route('**/api/v1/auth/register', (route) =>
    route.fulfill({ status: 201, json: authResponse }),
  );
  await page.route('**/api/v1/auth/login', (route) =>
    route.fulfill({ status: 200, json: authResponse }),
  );
  await page.route('**/api/v1/auth/logout', (route) => route.fulfill({ status: 204 }));
  await mockAccountApis(page);
  await mockEmptyStorefrontApis(page);

  await page.goto('/register');
  await page.getByLabel('Adresse e-mail').fill(user.email);
  await page.getByLabel('Mot de passe', { exact: true }).fill(user.password);
  await page.getByLabel('Confirmer le mot de passe').fill(user.password);
  await page.getByRole('button', { name: 'Créer mon compte' }).click();
  await expect(page.getByRole('heading', { name: 'Inscription réussie' })).toBeVisible();
  await page.getByRole('link', { name: 'Continuer' }).click();
  await expect(page.getByText(user.email).last()).toBeVisible();
  await expectResponsiveAtSupportedWidths(page);

  await page.getByRole('button', { name: 'Se déconnecter' }).click();
  await expect(page).toHaveURL('/');
  await page.getByRole('link', { name: 'Se connecter' }).first().click();
  await page.getByLabel('Adresse e-mail').fill(user.email);
  await page.getByLabel('Mot de passe', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('heading', { name: 'Connexion réussie' })).toBeVisible();
  await page.getByRole('link', { name: 'Continuer' }).click();
  await expect(page.getByText(user.email).last()).toBeVisible();
  await page.getByRole('button', { name: 'Se déconnecter' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', { name: 'Créer un compte' }).first()).toBeVisible();
});

test('searches and views a product, adds it to the cart, and blocks unpaid checkout', async ({
  page,
}) => {
  let cart: ReturnType<typeof makeCart> = makeCart([]);
  let orderCreateRequests = 0;

  await page.route('**/api/v1/auth/login', (route) =>
    route.fulfill({ status: 200, json: authResponse }),
  );
  await page.route(/\/api\/v1\/categories(?:\?.*)?$/, (route) =>
    route.fulfill({ status: 200, json: makePage([category], 1, 1) }),
  );
  await page.route('**/api/v1/products/*', (route) =>
    route.fulfill({ status: 200, json: product }),
  );
  await page.route(/\/api\/v1\/products(?:\?.*)?$/, (route) =>
    route.fulfill({ status: 200, json: makePage([product], 1, 1) }),
  );
  await page.route('**/api/v1/cart', (route) => route.fulfill({ status: 200, json: cart }));
  await page.route('**/api/v1/cart/items', (route) => {
    if (route.request().method() === 'POST') {
      cart = makeCart([
        {
          id: 'cart-item-1',
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          unitPrice: product.price,
          quantity: 1,
          lineTotal: product.price,
        },
      ]);
    }
    return route.fulfill({ status: 200, json: cart });
  });
  await mockAccountApis(page);
  await page.route('**/api/v1/users/me/addresses', (route) =>
    route.fulfill({ status: 200, json: [savedAddress] }),
  );
  await page.route(/\/api\/v1\/orders(?:\?.*)?$/, (route) => {
    if (route.request().method() === 'POST') {
      orderCreateRequests += 1;
    }
    return route.fulfill({ status: 200, json: makePage([], 0, 0) });
  });

  await signIn(page);
  await page.getByRole('link', { name: 'Continuer' }).click();
  await expect(page.getByRole('heading', { name: 'Mon compte' })).toBeVisible();
  await page.getByRole('banner').getByRole('link', { name: 'EcoApp' }).click();
  await page
    .getByRole('navigation', { name: 'Navigation principale' })
    .getByRole('link', { name: 'Catalogue', exact: true })
    .click();
  await page.getByRole('searchbox', { name: 'Rechercher' }).fill('Trail');
  await expect(page).toHaveURL(/q=Trail/);
  await page.getByRole('link', { name: `Voir le produit ${product.name}` }).click();
  await expect(page.getByRole('heading', { name: product.name })).toBeVisible();
  await expect(page).toHaveTitle(`${product.name} | EcoApp`);
  await page.getByRole('button', { name: 'Ajouter au panier' }).click();
  await expect(page.getByRole('status')).toContainText('1 unité ajoutée au panier');
  await page.getByRole('link', { name: 'Voir le panier' }).click();
  await expect(page.getByRole('heading', { name: product.name })).toBeVisible();
  await page.getByRole('button', { name: 'Continuer le checkout' }).click();

  await expect(page.getByRole('heading', { name: 'Adresse de livraison' })).toBeVisible();
  await page.getByRole('button', { name: 'Continuer', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Livraison', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Continuer', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Récapitulatif' })).toBeVisible();
  await page.getByRole('button', { name: 'Continuer vers le paiement' }).click();
  await expect(page.getByRole('heading', { name: 'Paiement indisponible' })).toBeVisible();
  await expectResponsiveAtSupportedWidths(page);
  expect(orderCreateRequests).toBe(0);
});

test('protects admin routes and renders backend-provided catalog metrics', async ({ page }) => {
  await page.route('**/api/v1/auth/login', (route) =>
    route.fulfill({ status: 200, json: authResponse }),
  );
  await page.route(/\/api\/v1\/products(?:\?.*)?$/, (route) =>
    route.fulfill({ status: 200, json: makePage([], 7, 7) }),
  );
  await page.route(/\/api\/v1\/categories(?:\?.*)?$/, (route) =>
    route.fulfill({ status: 200, json: makePage([], 3, 3) }),
  );

  await page.goto('/admin/dashboard');
  await expect(page).toHaveURL(/\/login\?/);
  await completeLogin(page);
  await page.getByRole('link', { name: 'Continuer' }).click();
  await expect(page.getByText('Produits actifs', { exact: true })).toBeVisible();
  await expect(page.getByText('7', { exact: true })).toBeVisible();
  await expect(page.getByText('3', { exact: true })).toBeVisible();
  await expectResponsiveAtSupportedWidths(page);
});

test('protects the vendor route without requesting unavailable seller data', async ({ page }) => {
  let vendorRequests = 0;
  await page.route('**/api/v1/auth/login', (route) =>
    route.fulfill({ status: 200, json: authResponse }),
  );
  await page.route('**/api/v1/vendor**', (route) => {
    vendorRequests += 1;
    return route.fulfill({ status: 404 });
  });

  await page.goto('/vendor/dashboard');
  await expect(page).toHaveURL(/\/login\?/);
  await completeLogin(page);
  await page.getByRole('link', { name: 'Continuer' }).click();
  await expect(page.getByText('Aucune statistique vendeur disponible')).toBeVisible();
  await expectResponsiveAtSupportedWidths(page);
  expect(vendorRequests).toBe(0);
});

test('keeps the storefront responsive and exposes a keyboard skip link', async ({ page }) => {
  await mockEmptyStorefrontApis(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'ECO APP' })).toBeVisible();
  await expect(page).toHaveTitle('EcoApp — Boutique en ligne');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    'Parcourez les catégories et les nouveautés publiées dans la boutique EcoApp.',
  );
  await page.keyboard.press('Tab');
  expect(
    await page.locator('.skip-link').evaluate((element) => element === document.activeElement),
  ).toBe(true);

  await page.getByRole('link', { name: 'Catalogue', exact: true }).click();
  await expect(page).toHaveTitle('Catalogue produits | EcoApp');
  for (const width of [375, 768, 1365]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  }
});

test('keeps catalog error states inside their desktop and mobile panels', async ({ page }) => {
  await page.route(/\/api\/v1\/categories(?:\?.*)?$/, (route) =>
    route.fulfill({ status: 503, json: { message: 'Unavailable' } }),
  );
  await page.route(/\/api\/v1\/products(?:\?.*)?$/, (route) =>
    route.fulfill({ status: 503, json: { message: 'Unavailable' } }),
  );

  await page.goto('/products');
  await expect(
    page.getByRole('alert').filter({ hasText: 'Catégories indisponibles' }),
  ).toBeVisible();
  await expect(page.getByRole('alert').filter({ hasText: 'Catalogue indisponible' })).toBeVisible();

  const desktop = await page.evaluate(() => ({
    categoryRight: document.querySelector('.catalog-category-error')?.getBoundingClientRect().right,
    resultsLeft: document.querySelector('.catalog-results')?.getBoundingClientRect().left,
  }));
  expect(desktop.categoryRight).toBeLessThanOrEqual(desktop.resultsLeft ?? 0);

  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByRole('button', { name: 'Rechercher et filtrer' }).click();
  await expect(page.getByRole('dialog', { name: 'Filtres' })).toBeVisible();
  await expect
    .poll(() =>
      page
        .locator('.catalog-filter-drawer')
        .evaluate((drawer) => drawer.getBoundingClientRect().right),
    )
    .toBeLessThanOrEqual(375);

  const mobile = await page.evaluate(() => ({
    fits: document.documentElement.scrollWidth <= window.innerWidth,
  }));
  expect(mobile.fits).toBe(true);
});

async function expectResponsiveAtSupportedWidths(page: Page): Promise<void> {
  for (const width of [375, 768, 1365]) {
    await page.setViewportSize({ width, height: 900 });
    const layout = await page.evaluate(() => ({
      fits: document.documentElement.scrollWidth <= window.innerWidth,
      overflowers: Array.from(document.querySelectorAll('body *'))
        .filter((element) => element.getBoundingClientRect().right > window.innerWidth)
        .map((element) => ({
          tag: element.tagName,
          className: typeof element.className === 'string' ? element.className : '',
          right: Math.round(element.getBoundingClientRect().right),
        }))
        .slice(0, 5),
    }));
    expect(
      layout.fits,
      `Horizontal overflow at ${width}px: ${JSON.stringify(layout.overflowers)}`,
    ).toBe(true);
  }
}

async function signIn(page: Page): Promise<void> {
  await page.goto('/login');
  await completeLogin(page);
}

async function completeLogin(page: Page): Promise<void> {
  await page.getByLabel('Adresse e-mail').fill(user.email);
  await page.getByLabel('Mot de passe', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('heading', { name: 'Connexion réussie' })).toBeVisible();
}

async function mockAccountApis(page: Page): Promise<void> {
  await page.route('**/api/v1/users/me', (route) => route.fulfill({ status: 200, json: user }));
  await page.route('**/api/v1/users/me/addresses', (route) =>
    route.fulfill({ status: 200, json: [] }),
  );
  await page.route(/\/api\/v1\/orders(?:\?.*)?$/, (route) =>
    route.fulfill({ status: 200, json: makePage([], 0, 0) }),
  );
}

async function mockEmptyStorefrontApis(page: Page): Promise<void> {
  await page.route(/\/api\/v1\/categories(?:\?.*)?$/, (route) =>
    route.fulfill({ status: 200, json: makePage([], 0, 0) }),
  );
  await page.route(/\/api\/v1\/products(?:\?.*)?$/, (route) =>
    route.fulfill({ status: 200, json: makePage([], 0, 0) }),
  );
}

function makeCart(
  items: Array<{
    id: string;
    productId: string;
    productName: string;
    sku: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }>,
): {
  id: string;
  items: typeof items;
  total: number;
  createdAt: string;
  updatedAt: string;
} {
  return {
    id: 'cart-1',
    items,
    total: items.reduce((total, item) => total + item.lineTotal, 0),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function makePage<T>(content: T[], totalElements: number, totalPages: number) {
  return {
    content,
    page: 0,
    size: Math.max(content.length, 1),
    totalElements,
    totalPages,
    last: true,
  };
}
