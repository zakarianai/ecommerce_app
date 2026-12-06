# Eco App

Backend REST API du marketplace Eco App, basé sur Java 21 et Spring Boot 3.5.16.

## Démarrage local

La configuration par défaut utilise H2 fichier (`./data/ecoapp`), Hibernate `ddl-auto: update` et désactive Flyway. PostgreSQL est utilisé par les tests d’intégration Testcontainers lorsque Docker est disponible.

```powershell
$env:JWT_SECRET = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
.\mvnw.cmd '-Dspring-boot.run.profiles=dev' 'spring-boot:run'
```

La console H2 est activée uniquement avec le profil `dev` et disponible sur `http://localhost:8080/h2-console` (JDBC `jdbc:h2:file:./data/ecoapp;AUTO_SERVER=TRUE`, utilisateur `sa`, mot de passe vide). Son accès HTTP est protégé séparément par HTTP Basic; l’API n’accepte que les tokens Bearer.

## Authentification et CORS

Les routes privées utilisent des JWT Bearer signés en HS256. Configurez `JWT_SECRET` avec une clé aléatoire Base64 décodée sur au moins 32 octets (par exemple générée avec `[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))` dans PowerShell); aucune clé réelle n’est versionnée. `JWT_EXPIRATION` vaut 3600000 ms et `JWT_REFRESH_EXPIRATION` vaut 2592000000 ms par défaut. Les mots de passe sont hachés avec BCrypt; les refresh tokens sont stockés sous forme de hash.

Inscription : `POST /api/v1/auth/register` avec `{"email":"user@example.com","password":"StrongPassword123"}`. Connexion : `POST /api/v1/auth/login` avec les mêmes champs; les deux répondent avec `accessToken`, `refreshToken`, `tokenType` et `expiresIn`. Dans Postman, sélectionnez **Authorization → Bearer Token** et collez `accessToken`; renouvelez via `POST /api/v1/auth/refresh` avec `{"refreshToken":"..."}`. `POST /api/v1/auth/logout` révoque toutes les sessions du compte et invalide immédiatement leurs JWT d’accès.

Le catalogue en lecture et les endpoints d’authentification register/login/refresh sont publics. Le rôle `USER` est affecté par le backend à l’inscription; les rôles `USER`, `VENDOR` et `ADMIN` sont initialisés sans créer de compte administrateur. Les écritures de catégories/produits et les changements de statut de commande exigent `ADMIN`. Configurez les origines Angular avec `CORS_ALLOWED_ORIGINS` (valeur locale par défaut : `http://localhost:4200`, plusieurs origines séparées par des virgules). Utilisez HTTPS en environnement de production.

## Documentation API

- Swagger UI : `http://localhost:8080/swagger-ui/index.html`
- OpenAPI JSON : `http://localhost:8080/v3/api-docs`

## Routes

| Méthode | Route | Accès |
| --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public — inscription, retourne les tokens |
| `POST` | `/api/v1/auth/login` | Public — connexion |
| `POST` | `/api/v1/auth/refresh` | Public — rotation d’un refresh token |
| `POST` | `/api/v1/auth/logout` | JWT — révoque toutes les sessions |
| `GET` | `/api/v1/auth/me` | JWT — profil courant |
| `GET`, `PUT`, `DELETE` | `/api/v1/users/me` | Compte authentifié |
| `GET`, `POST` | `/api/v1/users/me/addresses` | Compte authentifié |
| `GET` | `/api/v1/categories?name=&page=&size=&sort=` | Public |
| `GET` | `/api/v1/categories/{id}` | Public |
| `POST`, `PUT`, `DELETE` | `/api/v1/categories[/{id}]` | `ADMIN` |
| `GET` | `/api/v1/products?q=&categoryId=&minPrice=&maxPrice=&page=&size=&sort=` | Public — produits actifs |
| `GET` | `/api/v1/products/{id}` | Public — produits actifs |
| `POST`, `PUT`, `DELETE` | `/api/v1/products[/{id}]` | `ADMIN` |
| `GET` | `/api/v1/cart` | Compte authentifié |
| `POST` | `/api/v1/cart/items` | Compte authentifié |
| `PUT`, `DELETE` | `/api/v1/cart/items/{itemId}` | Compte authentifié |
| `DELETE` | `/api/v1/cart/items` | Compte authentifié — vider le panier |
| `POST` | `/api/v1/orders` | Compte authentifié |
| `GET` | `/api/v1/orders?page=&size=&sort=` | Compte authentifié — historique personnel |
| `GET` | `/api/v1/orders/{id}` | Compte propriétaire de la commande |
| `PATCH` | `/api/v1/orders/{id}/status` | `ADMIN` |

Les réponses paginées suivent le format `content`, `page`, `size`, `totalElements`, `totalPages` et `last`. Les erreurs API renvoient un objet JSON avec statut, message, chemin et détails de validation lorsqu’ils sont disponibles.

## Tests

```powershell
.\mvnw.cmd test
```

Les tests PostgreSQL Testcontainers sont ignorés automatiquement lorsque Docker n’est pas disponible; les tests REST et persistance H2 restent exécutables sans Docker.