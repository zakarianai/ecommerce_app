package com.example.eco_app.entity;

import org.hibernate.boot.MetadataSources;
import org.hibernate.boot.registry.StandardServiceRegistry;
import org.hibernate.boot.registry.StandardServiceRegistryBuilder;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class EntityMappingTests {

    @Test
    void hibernateBuildsMappingsForAllEntitiesWithoutConnectingToDatabase() {
        StandardServiceRegistry registry = new StandardServiceRegistryBuilder()
                .applySetting("hibernate.dialect", "org.hibernate.dialect.PostgreSQLDialect")
                .applySetting("hibernate.boot.allow_jdbc_metadata_access", false)
                .applySetting("hibernate.hbm2ddl.auto", "none")
                .build();

        try {
            var metadata = new MetadataSources(registry)
                    .addAnnotatedClass(User.class)
                    .addAnnotatedClass(Role.class)
                    .addAnnotatedClass(Permission.class)
                    .addAnnotatedClass(UserRole.class)
                    .addAnnotatedClass(RolePermission.class)
                    .addAnnotatedClass(RefreshToken.class)
                    .addAnnotatedClass(AuditLog.class)
                    .addAnnotatedClass(Category.class)
                    .addAnnotatedClass(Product.class)
                    .addAnnotatedClass(Cart.class)
                    .addAnnotatedClass(CartItem.class)
                    .addAnnotatedClass(Order.class)
                    .addAnnotatedClass(OrderItem.class)
                    .addAnnotatedClass(Payment.class)
                    .addAnnotatedClass(Address.class)
                    .buildMetadata();

            assertEquals(15, metadata.getEntityBindings().size());
        } finally {
            StandardServiceRegistryBuilder.destroy(registry);
        }
    }
}