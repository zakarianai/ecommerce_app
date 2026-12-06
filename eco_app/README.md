# EcoApp – Backend REST API

## Présentation du projet

EcoApp est une plateforme e-commerce développée autour d'une architecture frontend/backend. Cette partie du projet correspond au backend, chargé de gérer les données, les utilisateurs, l'authentification, le catalogue de produits, les paniers et les commandes.

L'application repose sur une API REST développée avec Java 21 et Spring Boot 3.5.16. Elle permet au frontend Angular de communiquer avec les différentes ressources de la plateforme à travers des endpoints dédiés.

Une attention particulière a été portée à la sécurité des échanges, à la gestion des sessions utilisateurs et au contrôle des accès selon les rôles.

## Technologies utilisées

- **Java 21** : langage de développement.
- **Spring Boot 3.5.16** : framework principal.
- **Spring Security** : sécurisation des endpoints et gestion des autorisations.
- **Spring Data JPA** : accès aux données et gestion de la persistance.
- **Hibernate** : mapping objet-relationnel.
- **H2 Database** : base de données utilisée pour le développement local.
- **PostgreSQL** : base utilisée pour les tests d'intégration avec Testcontainers.
- **JWT** : authentification basée sur des tokens.
- **BCrypt** : hachage des mots de passe.
- **Maven** : gestion des dépendances et compilation.
- **Swagger / OpenAPI** : documentation des endpoints REST.

## Installation et démarrage

### Prérequis

Pour exécuter le projet localement, il faut disposer de :

- Java 21.
- Maven, ou utiliser le Maven Wrapper fourni avec le projet.
- Docker, uniquement pour exécuter les tests PostgreSQL avec Testcontainers.

### Configuration de l'environnement

Le backend utilise H2 en mode fichier par défaut. Les données sont conservées dans le répertoire `./data/ecoapp`.

Avant de démarrer l'application, il est nécessaire de configurer une clé secrète pour la signature des JWT.

Sous PowerShell, exécuter :

```powershell
$env:JWT_SECRET = [Convert]::ToBase64String(
    [Security.Cryptography.RandomNumberGenerator]::GetBytes(32)
)
```

Cette commande génère une clé aléatoire encodée en Base64. Elle doit contenir au minimum 32 octets une fois décodée.

Aucune clé secrète réelle n'est stockée dans le dépôt Git.

### Lancement du backend

Depuis la racine du projet, exécuter :

```powershell
.\mvnw.cmd '-Dspring-boot.run.profiles=dev' 'spring-boot:run'
```

Le serveur démarre sur le port `8080`.

La configuration locale utilise notamment :

- H2 en mode fichier.
- Hibernate avec `ddl-auto: update`.
- Flyway désactivé.
- Console H2 activée uniquement avec le profil `dev`.

La console de la base de données est accessible à l'adresse :

http://localhost:8080/h2-console

Paramètres de connexion :

| Paramètre | Valeur |
|---|---|
| JDBC URL | `jdbc:h2:file:./data/ecoapp;AUTO_SERVER=TRUE` |
| Username | `sa` |
| Password | Vide |

L'accès HTTP à la console H2 est protégé séparément par HTTP Basic. Cette authentification est indépendante de celle utilisée par l'API, qui repose sur les tokens Bearer.

## Authentification et gestion des sessions

L'authentification est basée sur des JSON Web Tokens (JWT) signés avec l'algorithme HS256.

Lorsqu'un utilisateur s'inscrit ou se connecte, le backend lui retourne deux tokens :

- **Access Token** : utilisé pour accéder aux endpoints protégés.
- **Refresh Token** : utilisé pour renouveler la session lorsque le token d'accès expire.

Les mots de passe sont hachés avec BCrypt. Les refresh tokens sont également stockés sous forme de hash afin de ne pas conserver leur valeur originale en base de données.

### Inscription

L'inscription s'effectue à travers :

```http
POST /api/v1/auth/register
```

Exemple de requête :

```json
{
  "email": "user@example.com",
  "password": "StrongPassword123"
}
```

Le rôle `USER` est automatiquement attribué aux nouveaux comptes.

### Connexion

Pour authentifier un utilisateur :

```http
POST /api/v1/auth/login
```

Les identifiants sont transmis dans le corps de la requête avec les champs `email` et `password`.

Les réponses de connexion et d'inscription contiennent :

- `accessToken`
- `refreshToken`
- `tokenType`
- `expiresIn`

### Renouvellement du token

Lorsque l'access token expire, le client peut demander son renouvellement :

```http
POST /api/v1/auth/refresh
```

Le refresh token doit être transmis dans le corps de la requête :

```json
{
  "refreshToken": "..."
}
```

Le serveur effectue une rotation du refresh token et retourne les nouveaux tokens.

### Déconnexion

La déconnexion s'effectue avec :

```http
POST /api/v1/auth/logout
```

Cette opération révoque toutes les sessions du compte et invalide immédiatement les JWT d'accès associés.

### Utilisation avec Postman

Pour tester les endpoints protégés, ouvrir l'onglet Authorization dans Postman, sélectionner le type `Bearer Token` et renseigner la valeur de l'access token obtenu après connexion.

Le token sera automatiquement ajouté dans l'en-tête HTTP :

```http
Authorization: Bearer <accessToken>
```

## Gestion des autorisations

Le backend utilise trois rôles :

- `USER` : utilisateur standard de la plateforme.
- `VENDOR` : vendeur.
- `ADMIN` : administrateur.

Ces rôles sont initialisés au démarrage de l'application, sans création automatique d'un compte administrateur.

Les permissions sont appliquées au niveau des endpoints :

- La consultation du catalogue est publique.
- L'inscription et la connexion sont accessibles sans authentification.
- Les opérations liées au compte nécessitent une session valide.
- La création, la modification et la suppression des produits et catégories sont réservées aux administrateurs.
- La modification du statut d'une commande nécessite également le rôle `ADMIN`.

Les contrôles d'accès sont appliqués par le backend afin de protéger les opérations sensibles et les données des utilisateurs.

## Configuration CORS

Le backend autorise les communications avec le frontend à travers une configuration CORS.

La variable d'environnement utilisée est :

```text
CORS_ALLOWED_ORIGINS
```

Par défaut, l'origine autorisée en développement local est :

```text
http://localhost:4200
```

Plusieurs origines peuvent être définies en les séparant par des virgules.

En environnement de production, les communications doivent être effectuées en HTTPS.

## Documentation de l'API

La documentation des endpoints est générée avec Swagger et OpenAPI.

Une fois le serveur démarré, les interfaces sont disponibles aux adresses suivantes :

- Swagger UI : http://localhost:8080/swagger-ui/index.html
- OpenAPI JSON : http://localhost:8080/v3/api-docs

Swagger permet de consulter les différentes ressources exposées, leurs méthodes HTTP, les paramètres attendus et les structures des réponses.

## Endpoints disponibles

Les routes sont regroupées par domaine fonctionnel afin de faciliter leur utilisation depuis le frontend ou depuis des outils de test comme Postman.

### Authentification

| Méthode | Endpoint | Accès |
|---|---|---|
| POST | `/api/v1/auth/register` | Public |
| POST | `/api/v1/auth/login` | Public |
| POST | `/api/v1/auth/refresh` | Public |
| POST | `/api/v1/auth/logout` | Authentifié |
| GET | `/api/v1/auth/me` | Authentifié |

### Gestion du compte utilisateur

| Méthode | Endpoint | Accès |
|---|---|---|
| GET | `/api/v1/users/me` | Utilisateur authentifié |
| PUT | `/api/v1/users/me` | Utilisateur authentifié |
| DELETE | `/api/v1/users/me` | Utilisateur authentifié |
| GET | `/api/v1/users/me/addresses` | Utilisateur authentifié |
| POST | `/api/v1/users/me/addresses` | Utilisateur authentifié |

### Catégories

| Méthode | Endpoint | Accès |
|---|---|---|
| GET | `/api/v1/categories` | Public |
| GET | `/api/v1/categories/{id}` | Public |
| POST | `/api/v1/categories` | ADMIN |
| PUT | `/api/v1/categories/{id}` | ADMIN |
| DELETE | `/api/v1/categories/{id}` | ADMIN |

La consultation des catégories accepte notamment les paramètres `name`, `page`, `size` et `sort`.

### Produits

| Méthode | Endpoint | Accès |
|---|---|---|
| GET | `/api/v1/products` | Public |
| GET | `/api/v1/products/{id}` | Public |
| POST | `/api/v1/products` | ADMIN |
| PUT | `/api/v1/products/{id}` | ADMIN |
| DELETE | `/api/v1/products/{id}` | ADMIN |

Le catalogue public retourne uniquement les produits actifs.

La recherche et le filtrage peuvent utiliser les paramètres suivants :

- `q` : recherche textuelle.
- `categoryId` : filtrage par catégorie.
- `minPrice` : prix minimum.
- `maxPrice` : prix maximum.
- `page` : numéro de page.
- `size` : nombre d'éléments par page.
- `sort` : critère de tri.

### Panier

| Méthode | Endpoint | Accès |
|---|---|---|
| GET | `/api/v1/cart` | Utilisateur authentifié |
| POST | `/api/v1/cart/items` | Utilisateur authentifié |
| PUT | `/api/v1/cart/items/{itemId}` | Utilisateur authentifié |
| DELETE | `/api/v1/cart/items/{itemId}` | Utilisateur authentifié |
| DELETE | `/api/v1/cart/items` | Utilisateur authentifié |

Ces endpoints permettent de consulter le panier, d'ajouter des articles, de modifier les quantités, de supprimer un article ou de vider complètement le panier.

### Commandes

| Méthode | Endpoint | Accès |
|---|---|---|
| POST | `/api/v1/orders` | Utilisateur authentifié |
| GET | `/api/v1/orders` | Utilisateur authentifié |
| GET | `/api/v1/orders/{id}` | Propriétaire de la commande |
| PATCH | `/api/v1/orders/{id}/status` | ADMIN |

Chaque utilisateur peut créer une commande et consulter son propre historique. La consultation d'une commande individuelle est réservée à son propriétaire, tandis que la modification de son statut est réservée aux administrateurs.

## Format des réponses API

Les endpoints paginés utilisent une structure de réponse commune.

Les informations retournées comprennent :

| Champ | Description |
|---|---|
| `content` | Liste des éléments de la page |
| `page` | Numéro de la page |
| `size` | Nombre d'éléments par page |
| `totalElements` | Nombre total d'éléments |
| `totalPages` | Nombre total de pages |
| `last` | Indique s'il s'agit de la dernière page |

Cette structure permet au frontend de gérer la pagination de manière cohérente pour les produits, les catégories et les commandes.

En cas d'erreur, l'API retourne un objet JSON contenant le statut HTTP, un message explicatif, le chemin concerné et, lorsque cela est disponible, les détails des erreurs de validation.

## Tests

Le projet dispose de tests permettant de vérifier le comportement des différentes couches de l'application, notamment les endpoints REST et la persistance des données.

Pour exécuter l'ensemble des tests, utiliser Maven Wrapper :

```powershell
.\mvnw.cmd test
```

### Tests d'intégration

Les tests d'intégration utilisant PostgreSQL reposent sur Testcontainers.

Lorsqu'un environnement Docker est disponible, ces tests peuvent démarrer une instance PostgreSQL dédiée pour vérifier le comportement de l'application avec cette base de données.

Si Docker n'est pas disponible, les tests PostgreSQL concernés sont automatiquement ignorés. Les tests REST et les tests de persistance utilisant H2 restent exécutables.

## Configuration des principaux paramètres

Les paramètres sensibles et les valeurs propres à chaque environnement sont configurés à travers des variables d'environnement.

| Variable | Description |
|---|---|
| `JWT_SECRET` | Clé secrète utilisée pour signer les JWT |
| `JWT_EXPIRATION` | Durée de validité de l'access token |
| `JWT_REFRESH_EXPIRATION` | Durée de validité du refresh token |
| `CORS_ALLOWED_ORIGINS` | Origines autorisées pour les requêtes CORS |

Les durées par défaut sont :

- Access token : `3600000` millisecondes, soit 1 heure.
- Refresh token : `2592000000` millisecondes, soit 30 jours.

Il est recommandé de définir explicitement ces paramètres selon les besoins de chaque environnement et de ne jamais versionner les secrets dans le dépôt Git.

## Conclusion

Le backend EcoApp constitue la couche centrale de la plateforme e-commerce. Il assure la gestion des utilisateurs, l'authentification, le catalogue, les catégories, les paniers et les commandes à travers une API REST.

L'architecture repose sur Spring Boot et les mécanismes de sécurité de Spring Security. Elle permet au frontend Angular de consommer les différentes ressources tout en respectant les règles d'accès et la propriété des données.

La séparation entre les responsabilités métier, la persistance et les contrôles de sécurité fournit une base solide pour faire évoluer progressivement la plateforme.
