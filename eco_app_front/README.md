
# EcoApp – Frontend E-commerce

## Présentation du projet

EcoApp est une application e-commerce développée avec Angular et TypeScript. Elle propose une interface permettant aux utilisateurs de consulter un catalogue de produits, de gérer leur panier, de préparer leurs commandes et d'accéder à leur espace personnel.

L'application comprend également des interfaces dédiées à l'administration et aux vendeurs. Elle a été conçue pour communiquer avec un backend développé avec Spring Boot à travers une API REST.

L'objectif est de proposer une expérience utilisateur claire et cohérente, tout en respectant les fonctionnalités réellement disponibles côté serveur. Les fonctionnalités qui nécessitent des API encore inexistantes sont clairement identifiées et ne sont pas simulées.

## Technologies utilisées

- **Angular 22** : développement de l'interface utilisateur avec des composants standalone.
- **TypeScript** : typage strict et organisation du code.
- **RxJS** : gestion des flux asynchrones et des appels HTTP.
- **Angular Router** : navigation entre les différentes pages avec chargement différé.
- **Reactive Forms** : création et validation des formulaires.
- **Spring Boot** : backend et gestion des données.
- **REST API** : communication entre le frontend et le backend.
- **Playwright** : tests de bout en bout.

## Installation et démarrage

### Prérequis

Avant de lancer le projet, il faut disposer des éléments suivants :

- Node.js `^22.22.3` ou `^24.15.0`
- npm
- Un backend Spring Boot opérationnel pour tester les fonctionnalités nécessitant une connexion à l'API.

### Installation

Récupérer le projet et installer les dépendances :

```bash
npm install
```

### Lancement en développement

```bash
npm start
```

L'application sera accessible à l'adresse suivante :

http://localhost:4200

Le serveur de développement utilise la configuration Angular dédiée à l'environnement de développement.

## Structure du projet

Le code source est organisé par domaines fonctionnels afin de faciliter la maintenance et l'évolution de l'application.

```text
src/
├── app/
│   ├── core/
│   │   ├── api/
│   │   └── auth/
│   │
│   ├── shared/
│   │   ├── components/
│   │   └── models/
│   │
│   ├── features/
│   │   ├── storefront/
│   │   │   ├── components/
│   │   │   ├── data-access/
│   │   │   ├── models/
│   │   │   └── pages/
│   │   │
│   │   ├── customer/
│   │   ├── admin/
│   │   └── vendor/
│   │
│   ├── app.routes.ts
│   └── app.config.ts
│
└── environments/
```

Le dossier `core` regroupe les services fondamentaux de l'application, notamment la communication avec l'API et la gestion de l'authentification.

Le dossier `shared` contient les composants et modèles réutilisables dans plusieurs parties de l'application.

Le dossier `features` regroupe les différents espaces fonctionnels : boutique, compte client, administration et espace vendeur.

Cette organisation permet de séparer les responsabilités et d'éviter de mélanger les fonctionnalités des différents espaces.

## Fonctionnalités développées

### Boutique en ligne

La partie publique constitue le point d'entrée de l'application. Elle permet aux visiteurs de découvrir les produits disponibles et de consulter leurs informations.

Les fonctionnalités comprennent :

- Une page d'accueil présentant les catégories et les nouveautés.
- Un catalogue de produits avec pagination.
- Une recherche avec temporisation pour éviter les requêtes inutiles.
- Des filtres par catégorie et par prix.
- Plusieurs options de tri.
- Une page détaillée pour chaque produit.
- Une galerie adaptée aux informations fournies par le backend.

Les données du catalogue sont récupérées directement depuis l'API Spring Boot. Aucun produit fictif n'est utilisé comme solution de remplacement en production.

### Authentification et gestion des sessions

L'application propose des pages de connexion et d'inscription avec des formulaires réactifs et des validations conformes aux règles du backend.

Les échanges avec le serveur utilisent les endpoints suivants :

- `POST /api/v1/auth/login`
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`

La gestion des sessions repose sur des tokens d'accès et de renouvellement conservés uniquement en mémoire. Ils ne sont pas enregistrés dans le stockage local du navigateur.

Un interceptor ajoute automatiquement le token d'accès aux requêtes protégées. Lorsqu'une session expire, le mécanisme de renouvellement permet de récupérer un nouveau token.

Les requêtes simultanées partagent le même processus de renouvellement afin d'éviter plusieurs opérations inutiles.

Si le renouvellement échoue, la session est supprimée et l'utilisateur est redirigé vers la page de connexion.

### Panier et préparation des commandes

Le panier est connecté au backend et récupère les informations directement depuis le serveur.

L'utilisateur peut :

- Consulter les articles ajoutés.
- Modifier les quantités.
- Supprimer des articles.
- Consulter les montants calculés par le backend.
- Vérifier la disponibilité des produits.

Le processus de commande comprend la sélection ou la création d'une adresse, la vérification du stock et la présentation des différentes étapes du checkout.

La création finale de la commande reste désactivée, car le backend ne propose pas encore de système de livraison et de paiement complet. L'application ne génère donc pas de commandes fictives et ne collecte aucune information bancaire.

La page de confirmation permet uniquement de consulter une commande déjà existante.

### Espace client

Chaque utilisateur authentifié dispose d'un espace personnel pour consulter ses informations et suivre ses commandes.

Les fonctionnalités disponibles sont :

- Consultation et modification de l'adresse e-mail du compte.
- Consultation des adresses enregistrées.
- Ajout d'une nouvelle adresse.
- Consultation de l'historique des commandes.
- Consultation des détails d'une commande.
- Exportation de l'historique des commandes au format CSV.
- Gestion des informations du compte et déconnexion.

L'accès aux commandes est limité au compte authentifié. Le backend vérifie également que chaque commande consultée appartient bien à l'utilisateur concerné.

Certaines fonctionnalités, comme la gestion des favoris, les avis clients et le changement de mot de passe, ne sont pas encore disponibles dans l'API. Elles sont donc présentées comme indisponibles plutôt que de simuler un fonctionnement inexistant.

### Interface d'administration

L'espace administrateur dispose d'une interface indépendante avec une navigation latérale, un menu adapté aux appareils mobiles et un fil d'Ariane.

Le tableau de bord présente les statistiques réellement disponibles depuis le backend, notamment le nombre de produits actifs et de catégories.

L'administrateur peut également :

- Consulter la liste des produits.
- Rechercher et filtrer les produits.
- Ajouter un produit.
- Modifier un produit existant.
- Supprimer un produit après confirmation.
- Consulter les catégories.
- Créer, modifier et supprimer des catégories.

Les formulaires respectent les contraintes définies dans les DTO du backend.

Les erreurs retournées par l'API, notamment les réponses `403` et `409`, sont prises en compte et affichées dans l'interface.

Les autres fonctionnalités administratives qui nécessitent des endpoints supplémentaires ne sont pas présentées comme opérationnelles.

### Espace vendeur

L'application possède également un espace vendeur avec sa propre structure de navigation.

L'interface prévoit différentes rubriques pour les produits, les commandes, le stock, les ventes, les commissions, les retours et les paramètres du compte.

Cependant, le backend ne fournit pas encore les endpoints nécessaires à la gestion réelle de ces opérations.

Pour éviter tout accès non autorisé ou toute confusion, les pages concernées indiquent clairement les fonctionnalités qui ne sont pas encore disponibles.

Aucun appel aux endpoints génériques n'est effectué pour contourner l'absence de contrôle de propriété des données.

## Communication avec le backend

Les appels HTTP sont centralisés dans `ApiService`, qui utilise le service `HttpClient` d'Angular.

La base de l'API est configurable et utilise actuellement :

```text
/api/v1
```

En développement, le fichier `proxy.conf.json` redirige les requêtes vers le backend local :

```text
http://localhost:8080
```

Le backend doit donc être démarré séparément pour tester les fonctionnalités en intégration.

Les principales ressources utilisées sont :

| Ressource | Fonctionnalité |
|---|---|
| `/products` | Catalogue et gestion des produits |
| `/categories` | Gestion des catégories |
| `/auth` | Authentification et sessions |
| `/cart` | Gestion du panier |
| `/users/me` | Informations du compte |
| `/users/me/addresses` | Gestion des adresses |
| `/orders` | Consultation des commandes |

## Sécurité

La gestion de la sécurité repose principalement sur les mécanismes fournis par le backend.

Le frontend utilise :

- Des guards pour contrôler la navigation vers les espaces protégés.
- Un interceptor pour transmettre les tokens d'authentification.
- Une gestion centralisée des erreurs HTTP.
- Une conservation des tokens uniquement en mémoire.
- Un renouvellement de session partagé entre les requêtes simultanées.

Il est important de préciser que les guards Angular contrôlent uniquement l'accès aux routes côté client. Ils ne remplacent pas les autorisations et les vérifications de sécurité qui doivent être appliquées par le backend.

Le backend connaît les rôles `ADMIN`, `VENDOR` et `USER`, mais ne les expose pas actuellement dans le JWT ou dans la réponse `/api/v1/auth/me`.

Par conséquent, aucune permission supplémentaire n'est inventée ou déduite côté frontend.

## Optimisation et accessibilité

Plusieurs mesures ont été intégrées afin d'améliorer les performances et le confort d'utilisation :

- Utilisation de `OnPush` pour limiter les détections de changements inutiles sur les pages concernées.
- Chargement différé des routes.
- Gestion des abonnements en fonction du cycle de vie des composants.
- Recherche temporisée dans le catalogue.
- Adaptation des interfaces aux écrans mobiles.
- Présence d'un lien permettant d'accéder directement au contenu principal au clavier.
- Utilisation de rôles accessibles `status` et `alert` pour les messages d'export et les erreurs.

L'application définit également des titres et des descriptions pour les principales pages publiques. Les métadonnées du détail produit sont adaptées aux informations reçues depuis l'API.

Le rendu reste côté client : le projet ne configure pas actuellement de SSR ou de prérendu Angular.

## Tests et validation

Plusieurs commandes permettent de vérifier le fonctionnement du frontend.

### Compilation

```bash
npm run build
```

La compilation utilise la configuration de production par défaut.

### Tests unitaires

```bash
npm test -- --watch=false
```

### Tests de bout en bout

Installer Chromium pour Playwright :

```bash
npx playwright install chromium
```

Lancer ensuite les tests :

```bash
npm run test:e2e -- --workers=1
```

Les tests E2E démarrent le serveur frontend et utilisent des réponses simulées pour les appels API. Ils permettent de vérifier les parcours de l'interface, mais ne remplacent pas les tests d'intégration avec un backend réel.

## Limitations actuelles et évolutions possibles

Le frontend est construit autour des contrats réellement publiés par le backend. Certaines fonctionnalités nécessitent encore une évolution de l'API avant de pouvoir être finalisées.

Les principaux points à faire évoluer sont :

- Ajouter les URL des images dans les DTO produits.
- Ajouter la gestion des variantes et des attributs des produits.
- Ajouter les avis et les favoris.
- Exposer les rôles et permissions dans les réponses d'authentification.
- Mettre en place une gestion complète des vendeurs et de leurs produits.
- Ajouter les fonctionnalités de gestion globale des commandes.
- Développer les services de livraison et de paiement.
- Ajouter la gestion des promotions et des rapports.
- Ajouter les fonctionnalités de notifications.
- Prévoir une gestion des devises au niveau des produits.

Ces évolutions permettront de compléter progressivement les fonctionnalités déjà présentes sans introduire de dépendances artificielles ou de données fictives.

## Conclusion

EcoApp propose une base frontend structurée pour une application e-commerce construite avec Angular et Spring Boot.

Le projet couvre les principaux parcours d'une boutique en ligne, depuis la consultation du catalogue jusqu'à la gestion du compte client et des produits côté administration.

Une attention particulière a été portée à la séparation des fonctionnalités, à la communication avec le backend, à la gestion des sessions et à la cohérence des données affichées.

L'architecture actuelle permet de faire évoluer progressivement l'application à mesure que de nouvelles fonctionnalités et de nouveaux endpoints seront disponibles côté backend.
