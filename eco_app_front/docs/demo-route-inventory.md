# EcoApp route inventory for the demonstration

This inventory records routes declared in `src/app/app.routes.ts`. `/demo` is a local-only
demonstration index; it does not add business functionality or backend endpoints.

| Module        | Page                       | Existing route               | Current status                                                                   | Demo target                                                              |
| ------------- | -------------------------- | ---------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Storefront    | Home                       | `/`                          | Existing; public API-backed page                                                 | Demo catalog content                                                     |
| Storefront    | Product catalog            | `/products`                  | Existing; API-backed, URL-driven search/filter/sort/page                         | Local product search, filters, sort and pagination                       |
| Storefront    | Product detail             | `/products/:id`              | Existing; API-backed; product images are not in the API model                    | Local product and demo-only media                                        |
| Storefront    | Cart                       | `/cart`                      | Existing; requires authentication; API-backed                                    | Local mutable demo cart                                                  |
| Storefront    | Checkout                   | `/checkout`                  | Existing; requires authentication; order creation is intentionally blocked       | Existing form and stock-check flow using local data; no order submission |
| Storefront    | Order confirmation/details | `/orders/:id/confirmation`   | Existing; requires authentication; reads an existing order                       | Local demo order detail; no payment claim                                |
| Auth          | Login                      | `/login`                     | Existing; API-backed                                                             | Demo-only sign-in and local validation/errors                            |
| Auth          | Registration               | `/register`                  | Existing; API-backed                                                             | Demo-only local registration; no API request                             |
| Auth          | Forbidden                  | `/forbidden`                 | Existing                                                                         | Existing access-denied state                                             |
| Auth          | Forgot password            | —                            | Not present                                                                      | Remains unavailable; no route added                                      |
| Customer      | Dashboard                  | `/account`                   | Existing; requires authentication; profile/address/order API reads               | Local demo profile, addresses and orders                                 |
| Customer      | Profile                    | `/account/profile`           | Existing; requires authentication; profile API                                   | Local profile edit                                                       |
| Customer      | Addresses                  | `/account/addresses`         | Existing; requires authentication; address API                                   | Local address form and mutations                                         |
| Customer      | Order list                 | `/account/orders`            | Existing; requires authentication; current-user order API                        | Local paginated orders                                                   |
| Customer      | Order detail               | `/account/orders/:id`        | Existing; requires authentication; existing order-detail component               | Local demo order detail                                                  |
| Customer      | Settings                   | `/account/settings`          | Existing; requires authentication                                                | Existing settings page with its current supported behavior               |
| Customer      | Favorites                  | `/account/wishlist`          | Existing unavailable-capability page; no API                                     | Remains explicitly unavailable                                           |
| Customer      | Reviews                    | `/account/reviews`           | Existing unavailable-capability page; no API                                     | Remains explicitly unavailable                                           |
| Admin         | Root redirect              | `/admin`                     | Existing; redirects to dashboard and is auth-guarded                             | Demo preview access, clearly labelled                                    |
| Admin         | Dashboard                  | `/admin/dashboard`           | Existing; API-derived product/category counts                                    | Local counts from the demo catalog                                       |
| Admin         | Product list               | `/admin/products`            | Existing; API-backed list/search/filter/pagination                               | Local list/search/filter/pagination                                      |
| Admin         | Create product             | `/admin/products/new`        | Existing; API-backed form                                                        | Local-only create                                                        |
| Admin         | Product detail             | `/admin/products/:id`        | Existing; API-backed detail                                                      | Local demo product                                                       |
| Admin         | Edit product               | `/admin/products/:id/edit`   | Existing; API-backed form                                                        | Local-only edit                                                          |
| Admin         | Category list              | `/admin/categories`          | Existing; API-backed search/pagination                                           | Local list/search/pagination                                             |
| Admin         | Create category            | `/admin/categories/new`      | Existing; API-backed form                                                        | Local-only create                                                        |
| Admin         | Category detail            | `/admin/categories/:id`      | Existing; API-backed detail                                                      | Local demo category                                                      |
| Admin         | Edit category              | `/admin/categories/:id/edit` | Existing; API-backed form                                                        | Local-only edit                                                          |
| Admin         | Orders                     | `/admin/orders`              | Existing unavailable-capability page; no admin order collection API              | Remains unavailable                                                      |
| Admin         | Users and roles            | `/admin/users`               | Existing unavailable-capability page; no user-management API or role model       | Remains unavailable                                                      |
| Admin         | Brands                     | `/admin/brands`              | Existing unavailable-capability page; no API                                     | Remains unavailable                                                      |
| Admin         | Variants and attributes    | `/admin/variants`            | Existing unavailable-capability page; no API                                     | Remains unavailable                                                      |
| Admin         | Inventory and warehouses   | `/admin/inventory`           | Existing unavailable-capability page; no API                                     | Remains unavailable                                                      |
| Admin         | Promotions and coupons     | `/admin/promotions`          | Existing unavailable-capability page; no API                                     | Remains unavailable                                                      |
| Admin         | Sellers                    | `/admin/sellers`             | Existing unavailable-capability page; no API                                     | Remains unavailable                                                      |
| Admin         | Returns and refunds        | `/admin/returns`             | Existing unavailable-capability page; no API                                     | Remains unavailable                                                      |
| Admin         | Reports and exports        | `/admin/reports`             | Existing unavailable-capability page; no API                                     | Remains unavailable                                                      |
| Vendor        | Dashboard                  | `/vendor/dashboard`          | Existing; requires auth; explicit notice that vendor data/API is absent          | Remains unavailable; no statistics fabricated                            |
| Vendor        | Products                   | `/vendor/products`           | Existing unavailable-capability page; no seller-scoped API                       | Remains unavailable                                                      |
| Vendor        | Orders                     | `/vendor/orders`             | Existing unavailable-capability page; no seller order API                        | Remains unavailable                                                      |
| Vendor        | Inventory                  | `/vendor/inventory`          | Existing unavailable-capability page; no seller inventory API                    | Remains unavailable                                                      |
| Vendor        | Sales                      | `/vendor/sales`              | Existing unavailable-capability page; no seller analytics API                    | Remains unavailable                                                      |
| Vendor        | Commissions and payouts    | `/vendor/commissions`        | Existing unavailable-capability page; no API or calculation rules                | Remains unavailable                                                      |
| Vendor        | Returns                    | `/vendor/returns`            | Existing unavailable-capability page; no seller return API                       | Remains unavailable                                                      |
| Vendor        | Profile                    | `/vendor/profile`            | Existing unavailable-capability page; no vendor profile or role in auth response | Remains unavailable                                                      |
| Vendor        | Settings                   | `/vendor/settings`           | Existing unavailable-capability page; no API or permission model                 | Remains unavailable                                                      |
| Routing       | Unknown route              | `/**`                        | Existing not-found placeholder                                                   | Remains not found                                                        |
| Demonstration | Route index                | `/demo`                      | Demo-only route, enabled by the demo build                                       | Lists the existing routes and local demo account                         |

## Demo safety rules

- The demonstration is opt-in and development-only. Production always selects API providers.
- Demo data is held in an in-memory store and is never sent through `ApiService`.
- Demo access is a preview mode, not a backend identity, role, permission, or authorization grant.
- Product imagery is presentation metadata/assets only; it is not added to the API `Product` DTO.
- No order is created, no payment is simulated, and unavailable features stay unavailable.
