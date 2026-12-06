# EcoApp Frontend

Frontend e-commerce réalisé avec Angular 22, TypeScript strict et des composants standalone.
La boutique publique consomme le catalogue et les catégories du backend Spring Boot. Le panier et
les étapes préparatoires du checkout utilisent les contrats disponibles côté backend.

## Prérequis

- Node.js `^22.22.3` ou `^24.15.0` (versions prises en charge par Angular 22)
- npm

## Développement

```bash
npm install
npm start
```

Le serveur local est disponible sur `http://localhost:4200`.

## Validation

```bash
npm run build
npm test -- --watch=false
npx playwright install chromium
npm run test:e2e -- --workers=1
```

Le build par défaut utilise la configuration production. Le serveur de développement sélectionne
la configuration Angular `development`. Les tests E2E démarrent le serveur frontend et interceptent
les appels API avec des réponses de test ; ils ne valident pas l’intégration avec un backend réel.

## Organisation

```text
src/app/
  core/api/                 Client HTTP générique et configuration de l’API
  core/auth/                Session en mémoire, guard et interceptor
  shared/components/        Navigation, états UI et page placeholder
  shared/models/            Interfaces UI partagées
  features/storefront/
    components/             Carte, grille, filtres et galerie de produits
    data-access/            Services catalogue, panier, adresses et commandes
    models/                 Contrats API catalogue, panier, adresses et commandes
    pages/                  Accueil, catalogue, détail, panier et checkout
  features/customer/        Espace client, profil, adresses, commandes et paramètres
  features/admin/           Layout, tableau de bord et CRUD produits/catégories
  features/vendor/          Layout vendeur et pages limitées aux contrats publiés
  app.routes.ts             Routes lazy-loaded
  app.config.ts             Fournisseurs Angular
src/environments/           Configuration de développement et production
```

Routes principales : `/`, `/products`, `/products/:id`, `/cart`, `/checkout`,
`/orders/:id/confirmation`, `/account`, `/account/profile`, `/account/addresses`,
`/account/orders`, `/account/orders/:id`, `/account/wishlist`, `/account/reviews` et
`/account/settings`,
`/admin/dashboard`, `/admin/products`, `/admin/categories` et les modules d’administration signalés
comme indisponibles, `/vendor/dashboard`, `/vendor/products`, `/vendor/orders`,
`/vendor/inventory`, `/vendor/sales`, `/vendor/commissions`, `/vendor/returns`,
`/vendor/profile` et `/vendor/settings`. Les guards assurent
uniquement la navigation côté client et ne remplacent pas l’autorisation backend.

## API

`ApiService` centralise les appels `HttpClient`. La base configurable vaut `/api/v1`.

- `GET /api/v1/products/{id}` fournit le détail public d’un produit par UUID.
- `GET /api/v1/products` accepte `q`, `categoryId`, `minPrice`, `maxPrice`, `page`, `size` et
  `sort`. Le DTO paginé contient `content`, `page`, `size`, `totalElements`, `totalPages` et `last`.
- `GET /api/v1/categories` accepte `name`, `page`, `size` et `sort`, avec le même format de page.
- `GET /api/v1/categories/{id}` existe côté backend ; les écrans de la boutique n’en ont pas besoin
  pour l’instant.

La recherche est temporisée côté client. Le catalogue reflète les paramètres dans l’URL, utilise
la pagination zéro-based du backend et propose les tris supportés par les champs disponibles :
date de création, prix et nom. Les catégories sont chargées en pages successives. Aucun produit
statique n’est embarqué ou utilisé comme repli en production.

Le DTO produit ne fournit actuellement ni URL d’image, ni variantes, ni attributs filtrables, ni
avis, ni indicateur de popularité, ni code devise. En conséquence, la galerie affiche un état
explicite sans image, les variantes et avis ne sont pas simulés, et aucun tri « popularité » ni
filtre d’attribut n’est proposé. L’accueil montre les catégories et les nouveautés triées par
`createdAt`; l’API ne permet pas de construire une sélection populaire ou une promotion réelle.
L’affichage EUR a été choisi pour cette boutique ; le backend devra ajouter une devise au contrat
produit si plusieurs devises doivent être prises en charge.

## Authentification (Phase B)

Les pages `/login` et `/register` utilisent Reactive Forms et les validations du backend (email,
mot de passe de 10 à 72 caractères). Les appels utilisent les routes vérifiées du backend :

- `POST /api/v1/auth/login` et `POST /api/v1/auth/register` avec `{ email, password }`
- `POST /api/v1/auth/refresh` avec `{ refreshToken }` ; le refresh token est renouvelé par le serveur
- `POST /api/v1/auth/logout` avec Bearer ; le backend révoque toutes les sessions du compte

Le backend renvoie actuellement les deux tokens dans le corps JSON et n’émet pas de cookie HttpOnly.
Le frontend conserve donc access et refresh tokens uniquement en mémoire, jamais dans Web Storage.
Un rechargement de page ferme la session locale. Une évolution backend vers un cookie HttpOnly
nécessiterait aussi des changements CORS/CSRF.

L’interceptor ajoute `Authorization: Bearer` aux appels protégés. Un `401` déclenche une seule
rotation du refresh token partagée entre les requêtes simultanées ; si elle échoue, la session est
effacée et l’utilisateur est renvoyé vers la connexion. Un `403` affiche la page d’accès refusé sans
déconnecter l’utilisateur.

`AuthGuard` protège l’espace compte, admin et vendeur contre les visiteurs non connectés. Il ne
remplace pas les autorisations du backend. Le backend connaît `ADMIN`, `VENDOR` et `USER`, mais
n’expose actuellement aucun rôle dans le JWT ou la réponse `/api/v1/auth/me`; le rôle `CUSTOMER`
n’existe pas. Le RBAC et les menus par rôle sont donc volontairement différés : le frontend ne
déduit ni ne fabrique de permissions.

En développement, `proxy.conf.json` transmet `/api` à `http://localhost:8080`. Le backend doit
être démarré séparément pour tester les formulaires en intégration.

## Design system

Les variables CSS et les styles de base se trouvent dans `src/styles.css`. Les styles propres aux
pages restent encapsulés dans leurs feuilles de style de composant.

## Panier et checkout (Phase D)

Les pages `/cart` et `/checkout` sont protégées par le guard de session. Le panier charge ses lignes
depuis `GET /api/v1/cart`, utilise les montants retournés par le serveur pour l’affichage et envoie
les changements de quantité/suppressions aux routes documentées. Le stock de chaque ligne est
revérifié par l’API produit ; une indisponibilité, un stock insuffisant ou une réponse `409` bloque
la poursuite et affiche une erreur explicite. Le détail produit propose l’ajout au panier après
connexion.

Le checkout permet de sélectionner ou créer une adresse via `/api/v1/users/me/addresses`, revérifie
le stock et présente les étapes d’adresse, livraison, récapitulatif et paiement. Le backend ne
fournissant ni méthodes/devis de livraison, ni endpoint de paiement, ces montants et options ne sont
pas inventés. La soumission reste volontairement bloquée : le frontend n’appelle pas
`POST /api/v1/orders`, ne crée pas de commande impayée et ne collecte aucune donnée bancaire.

`/orders/:id/confirmation` relit uniquement une commande existante par `GET /api/v1/orders/{id}`.
Elle présente le statut tel que retourné par le backend et identifie explicitement le statut `PENDING`
comme non finalisé ; aucune confirmation de paiement n’est simulée.

## Espace client (Phase E)

Les routes `/account/**` sont protégées par `AuthGuard`; les appels API utilisent la session Bearer.
Le backend rattache les profils, adresses et commandes au compte authentifié; la lecture d’une
commande par ID vérifie aussi sa propriété côté serveur.

- `GET /api/v1/users/me` et `PUT /api/v1/users/me` : le DTO de profil ne fournit que l’e-mail,
  modifiable avec validation e-mail et limite de 320 caractères. Les autres informations
  personnelles ne sont pas exposées par ce backend.
- `GET /api/v1/users/me/addresses` et `POST /api/v1/users/me/addresses` : liste et création selon
  les validations `AddressRequestDTO`. L’API ne distingue pas les types livraison/facturation et ne
  fournit ni modification ni suppression d’adresse.
- `GET /api/v1/orders` fournit l’historique paginé; `GET /api/v1/orders/{id}` fournit le détail et
  le statut. Le backend ne retourne pas de transporteur ou de numéro de suivi.

Swagger/OpenAPI ne publie aucun endpoint de wishlist/favoris ou d’avis. Les pages correspondantes
expliquent cette indisponibilité sans inventer d’API, envoyer de faux avis ou conserver des favoris
locaux présentés comme synchronisés. Aucun endpoint de changement de mot de passe n’est disponible;
la page des paramètres propose les informations de compte et la déconnexion réelle. La désactivation
du compte exposée par le backend n’est pas déclenchée depuis cette phase.

## Administration (Phase F)

Le layout d’administration utilise une barre latérale rétractable, une navigation mobile et un fil
d’Ariane. Le dashboard affiche uniquement les totaux de produits actifs et de catégories renvoyés par
les API réelles; aucun chiffre d’affaires, volume de commandes ou graphique fictif n’est ajouté.

Les modules `/admin/products` et `/admin/categories` disposent de listes filtrables/paginées, détails,
formulaires de création et modification et confirmations avant suppression. Les validations de
formulaire suivent les limites des `ProductRequestDTO` et `CategoryRequestDTO`. Les erreurs API,
notamment les réponses `403` et `409`, restent visibles.

Swagger (`/v3/api-docs`) confirme les routes `GET/POST /api/v1/products`,
`GET/PUT/DELETE /api/v1/products/{id}`, `GET/POST /api/v1/categories` et
`GET/PUT/DELETE /api/v1/categories/{id}`. La liste produit ne retourne que les produits actifs et les
DTO produit ne contiennent pas d’image. Les pages indiquent ces limites sans simuler les éléments
absents.

Les contrôleurs disponibles ne fournissent pas de liste globale des commandes, de gestion des
clients/rôles, des marques, variantes/attributs, entrepôts, promotions, vendeurs, retours, rapports
ou exports. Ces entrées de navigation affichent la capacité absente, sans inventer d’endpoint ni
donnée. `GET /api/v1/orders` reste limité à l’utilisateur connecté; seule la mise à jour de statut
est réservée à `ADMIN`. Le backend n’inclut aucun rôle dans l’authentification ou `/auth/me`, donc
l’interface ne prétend pas appliquer un RBAC local. Les autorisations backend restent la protection
effective des opérations sensibles.

## Espace vendeur (Phase G)

Le layout vendeur est indépendant de l’administration et comprend une barre latérale rétractable,
une navigation mobile et un fil d’Ariane. Le dashboard ne présente pas de statistiques sans endpoint
vendeur réel.

La vérification de Swagger confirme qu’aucun endpoint ni DTO vendeur n’est publié. En particulier,
la recherche produit n’est pas filtrée par propriétaire, les mutations catalogue sont réservées à
`ADMIN`, l’historique des commandes est limité au compte utilisateur courant et aucune API de stock
vendeur, reporting de ventes, commission, reversement ou retour n’est disponible. Le profil de
l’utilisateur courant ne contient ni rôle ni permissions.

Les pages vendeur inaccessibles expliquent ces limites et ne font aucun appel aux routes génériques
qui pourraient exposer des données d’autres comptes. Aucun `VendorService` n’est créé avant
l’apparition de contrats backend avec filtrage de propriété et autorisations serveur. Le guard
existant vérifie uniquement la session; il n’est pas considéré comme une protection des données.

## Optimisation et accessibilité (Phase H)

Les dashboards client, administrateur et vendeur, ainsi que les pages publiques de catalogue, utilisent
la détection de changements `OnPush`; le chargement différé existant et les abonnements liés à la durée
de vie des composants sont conservés.

Le compte client peut exporter son propre historique de commandes en CSV. L’export charge toutes les
pages de `GET /api/v1/orders` (qui reste limité au compte authentifié), reprend les montants retournés
par le serveur et protège les cellules susceptibles d’être interprétées comme des formules. Aucun
export global, rapport administrateur/vendeur ou indicateur agrégé n’est ajouté : les API correspondantes
ne sont pas publiées.

La boutique définit des titres et descriptions pour l’accueil et le catalogue; le détail produit adapte
les métadonnées aux informations retournées par l’API. L’application ne configure pas SSR/prérendu :
les métadonnées dynamiques restent donc limitées au rendu côté client. Les DTO produits ne contenant
pas d’URL d’image, aucune optimisation d’image distante n’est possible pour le moment.

Un lien clavier « Aller au contenu principal » est disponible sur les layouts, les pages d’authentification
et la page introuvable. Les messages d’export utilisent des rôles accessibles `status` et `alert`.
Swagger ne publie aucune API de notifications; aucun flux local ou notification simulée n’est présenté
comme synchronisé au backend.
