# Modèle des entités

Le modèle regroupe les entités d’identité/RBAC et les entités métier de catalogue, panier, commande, paiement et adresse. Les entités métier sont mappées en Java, mais leurs migrations Flyway restent à ajouter avant la validation contre une base PostgreSQL.

```mermaid
classDiagram
    class User {
        UUID id
        String email
        String passwordHash
        boolean enabled
        Instant createdAt
        Instant updatedAt
        Long version
    }
    class Role {
        UUID id
        String code
        String name
        Instant createdAt
    }
    class Permission {
        UUID id
        String code
        String description
        Instant createdAt
    }
    class UserRole {
        UserRoleId id
        Instant assignedAt
    }
    class RolePermission {
        RolePermissionId id
        Instant assignedAt
    }
    class RefreshToken {
        UUID id
        String tokenHash
        Instant expiresAt
        Instant revokedAt
        Instant createdAt
    }
    class AuditLog {
        UUID id
        String action
        String targetType
        String targetId
        Instant occurredAt
        String correlationId
        Map details
    }
    class Category {
        UUID id
        String name
        String slug
        Instant createdAt
        Instant updatedAt
    }
    class Product {
        UUID id
        String sku
        String name
        String slug
        BigDecimal price
        int stockQuantity
        boolean active
    }
    class Cart {
        UUID id
        Instant createdAt
        Instant updatedAt
    }
    class CartItem {
        UUID id
        int quantity
    }
    class Order {
        UUID id
        String orderNumber
        OrderStatus status
        BigDecimal subtotal
        BigDecimal total
        String currency
    }
    class OrderItem {
        UUID id
        String productNameSnapshot
        BigDecimal unitPrice
        int quantity
    }
    class Payment {
        UUID id
        PaymentStatus status
        PaymentMethod method
        BigDecimal amount
        String currency
    }
    class Address {
        UUID id
        String recipientName
        String addressLine1
        String city
        String postalCode
        String countryCode
    }

    User "1" --> "0..*" UserRole : role assignments
    Role "1" --> "0..*" UserRole : assigned users
    Role "1" --> "0..*" RolePermission : granted permissions
    Permission "1" --> "0..*" RolePermission : assigned roles
    User "1" --> "0..*" RefreshToken : owns
    RefreshToken "0..*" --> "0..1" RefreshToken : replaced by
    User "0..1" --> "0..*" AuditLog : actor
    Category "1" --> "0..*" Product : contains
    User "1" --> "0..1" Cart : owns
    Cart "1" --> "0..*" CartItem : contains
    Product "1" --> "0..*" CartItem : selected
    User "1" --> "0..*" Order : places
    Order "1" --> "0..*" OrderItem : contains
    Product "1" --> "0..*" OrderItem : ordered
    Order "1" --> "0..*" Payment : payment attempts
    User "1" --> "0..*" Address : owns
    Order "*" --> "1" Address : ships to
    Order "*" --> "0..1" Address : bills to
```

## Décisions techniques

- Les identifiants sont des `UUID` et les dates des `Instant`, conformément au schéma existant d’identité (`UUID` et `TIMESTAMP WITH TIME ZONE`). Les remplacer par `Long` ou `LocalDateTime` romprait la compatibilité avec la validation Hibernate.
- `UserRole` et `RolePermission` sont des entités associatives avec clés composites, car leurs tables portent `assigned_at`; une relation `@ManyToMany` directe ne mapperait pas cette donnée.
- Les relations utilisent le chargement paresseux lorsque pertinent et aucune cascade de suppression n’est configurée.
- Les statuts de commande et de paiement ainsi que le moyen de paiement sont des enums persistés avec `EnumType.STRING`. La contrainte d’unicité insensible à la casse de l’email reste assurée par l’index fonctionnel Flyway, non par `@Column(unique = true)`.
- Les détails d’audit sont représentés par une `Map<String, Object>` stockée en PostgreSQL `jsonb`.
- Les lignes de commande conservent le nom, le SKU et le prix au moment de l’achat; les détails de carte bancaire ne sont pas stockés dans `Payment`.
- Les relations métier n’utilisent pas de cascade de suppression; les associations vers les entités parentes sont paresseuses.