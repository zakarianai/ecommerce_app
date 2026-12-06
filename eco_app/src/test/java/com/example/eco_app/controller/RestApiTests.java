package com.example.eco_app.controller;

import com.example.eco_app.EcoAppApplication;
import com.example.eco_app.entity.Category;
import com.example.eco_app.entity.Product;
import com.example.eco_app.entity.Role;
import com.example.eco_app.entity.UserRole;
import com.example.eco_app.entity.UserRoleId;
import com.example.eco_app.repository.RoleRepository;
import com.example.eco_app.repository.UserRoleRepository;
import com.example.eco_app.service.CategoryService;
import com.example.eco_app.service.ProductService;
import com.example.eco_app.service.UserService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(classes = EcoAppApplication.class, properties = {
        "spring.datasource.url=jdbc:h2:mem:rest-api-tests;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.show-sql=false",
        "spring.h2.console.enabled=true",
        "app.cors.allowed-origins=http://localhost:4200",
        "jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY="
})
@AutoConfigureMockMvc
class RestApiTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private CategoryService categoryService;

    @Autowired
    private ProductService productService;

    @Autowired
    private UserService userService;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRoleRepository userRoleRepository;

    @Test
    void registrationAuthenticationCatalogCartAndOrderFlowWorksWithoutExposingEntities() throws Exception {
        String email = "buyer-" + UUID.randomUUID() + "@example.com";
        String password = "StrongPassword123";
        String accessToken = register(email, password);

        mockMvc.perform(get("/api/v1/users/me").with(bearer(accessToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());

        mockMvc.perform(get("/api/v1/auth/me").with(bearer(accessToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email));

        mockMvc.perform(get("/api/v1/cart"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        String categorySlug = "category-" + UUID.randomUUID();
        Category category = categoryService.createCategory("Test category", categorySlug, "For API test");
        Product product = productService.addProduct(Product.builder()
                .sku("SKU-" + UUID.randomUUID())
                .name("Test reusable bottle")
                .slug("bottle-" + UUID.randomUUID())
                .description("Reusable bottle")
                .price(new BigDecimal("8.25"))
                .stockQuantity(5)
                .active(true)
                .build(), category.getId());

        mockMvc.perform(get("/api/v1/products")
                        .param("categoryId", category.getId().toString())
                        .param("minPrice", "8.00")
                        .param("maxPrice", "9.00")
                        .param("page", "0")
                        .param("size", "10")
                        .param("sort", "price,asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(product.getId().toString()))
                .andExpect(jsonPath("$.content[0].categoryId").value(category.getId().toString()))
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(post("/api/v1/categories")
                        .with(bearer(accessToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"No permission\",\"slug\":\"no-permission\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        String addressBody = """
                {"label":"Home","recipientName":"Test Buyer","phoneNumber":"+33123456789",
                 "addressLine1":"1 rue de Test","city":"Paris","postalCode":"75001",
                 "countryCode":"fr","defaultAddress":true}
                """;
        String addressJson = mockMvc.perform(post("/api/v1/users/me/addresses")
                        .with(bearer(accessToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(addressBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.countryCode").value("FR"))
                .andReturn().getResponse().getContentAsString();
        String addressId = objectMapper.readTree(addressJson).get("id").asText();

        mockMvc.perform(post("/api/v1/cart/items")
                        .with(bearer(accessToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productId\":\"" + product.getId() + "\",\"quantity\":2}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(16.50))
                .andExpect(jsonPath("$.items[0].lineTotal").value(16.50));

        String orderBody = "{\"shippingAddressId\":\"" + addressId + "\",\"currency\":\"EUR\"}";
        String orderJson = mockMvc.perform(post("/api/v1/orders")
                        .with(bearer(accessToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(orderBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.total").value(16.50))
                .andExpect(jsonPath("$.items[0].productName").value("Test reusable bottle"))
                .andReturn().getResponse().getContentAsString();
        String orderId = objectMapper.readTree(orderJson).get("id").asText();

        mockMvc.perform(get("/api/v1/orders/{id}", orderId).with(bearer(accessToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1));
        mockMvc.perform(get("/api/v1/orders").with(bearer(accessToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(orderId));

        String otherEmail = "other-" + UUID.randomUUID() + "@example.com";
        String otherToken = register(otherEmail, password);
        mockMvc.perform(get("/api/v1/orders/{id}", orderId).with(bearer(otherToken)))
                .andExpect(status().isNotFound());

        assignAdmin(email);
        mockMvc.perform(patch("/api/v1/orders/{id}/status", orderId)
                        .with(bearer(accessToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CONFIRMED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));

        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paths['/api/v1/products']").exists());
    }

    @Test
    void adminCanManageCatalogAndUsersCanUpdateAndDisableTheirOwnProfile() throws Exception {
        String email = "admin-" + UUID.randomUUID() + "@example.com";
        String password = "StrongPassword123";
        String accessToken = register(email, password);
        assignAdmin(email);

        String slug = "category-" + UUID.randomUUID();
        String categoryJson = mockMvc.perform(post("/api/v1/categories")
                        .with(bearer(accessToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"New category\",\"slug\":\"" + slug + "\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String categoryId = objectMapper.readTree(categoryJson).get("id").asText();

        mockMvc.perform(put("/api/v1/categories/{id}", categoryId)
                        .with(bearer(accessToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Updated category\",\"slug\":\"" + slug + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Updated category"));
        mockMvc.perform(get("/api/v1/categories/{id}", categoryId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slug").value(slug));

        String sku = "SKU-" + UUID.randomUUID();
        String productSlug = "product-" + UUID.randomUUID();
        String productBody = "{\"sku\":\"" + sku + "\",\"name\":\"Admin product\",\"slug\":\""
                + productSlug + "\",\"price\":12.50,\"stockQuantity\":8,\"active\":true,\"categoryId\":\""
                + categoryId + "\"}";
        String productJson = mockMvc.perform(post("/api/v1/products")
                        .with(bearer(accessToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(productBody))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String productId = objectMapper.readTree(productJson).get("id").asText();

        mockMvc.perform(put("/api/v1/products/{id}", productId)
                        .with(bearer(accessToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(productBody.replace("12.50", "15.00")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.price").value(15.00));

        mockMvc.perform(post("/api/v1/cart/items")
                        .with(bearer(accessToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productId\":\"" + productId + "\",\"quantity\":2}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].quantity").value(2));
        String cartItemId = mockMvc.perform(get("/api/v1/cart").with(bearer(accessToken)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String itemId = objectMapper.readTree(cartItemId).get("items").get(0).get("id").asText();
        mockMvc.perform(put("/api/v1/cart/items/{itemId}", itemId)
                        .with(bearer(accessToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"quantity\":3}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].quantity").value(3));
        mockMvc.perform(delete("/api/v1/cart/items/{itemId}", itemId).with(bearer(accessToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isEmpty());
        mockMvc.perform(delete("/api/v1/cart/items").with(bearer(accessToken)))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/v1/products/{id}", productId).with(bearer(accessToken)))
                .andExpect(status().isNoContent());
        mockMvc.perform(delete("/api/v1/categories/{id}", categoryId).with(bearer(accessToken)))
                .andExpect(status().isNoContent());

        String updatedEmail = "renamed-" + UUID.randomUUID() + "@example.com";
        mockMvc.perform(put("/api/v1/users/me")
                        .with(bearer(accessToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + updatedEmail + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(updatedEmail));
        mockMvc.perform(delete("/api/v1/users/me").with(bearer(accessToken)))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/v1/users/me").with(bearer(accessToken)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void jwtLoginRejectsBadCredentialsAndRefreshRotationAndLogoutRevokeTokens() throws Exception {
        String email = "jwt-" + UUID.randomUUID() + "@example.com";
        String password = "StrongPassword123";
        String registrationToken = register(email, password);

        String credentials = objectMapper.writeValueAsString(java.util.Map.of("email", email, "password", password));
        String loginJson = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.expiresIn").value(3600))
                .andReturn().getResponse().getContentAsString();
        var login = objectMapper.readTree(loginJson);
        String loginAccessToken = login.get("accessToken").asText();
        String oldRefreshToken = login.get("refreshToken").asText();

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(java.util.Map.of(
                                "email", email, "password", "WrongPassword123"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials))
                .andExpect(status().isConflict());

        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer not-a-jwt"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/auth/me").with(bearer(loginAccessToken)))
                .andExpect(status().isOk());

        String refreshedJson = mockMvc.perform(post("/api/v1/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(java.util.Map.of("refreshToken", oldRefreshToken))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String refreshedAccessToken = objectMapper.readTree(refreshedJson).get("accessToken").asText();
        String newRefreshToken = objectMapper.readTree(refreshedJson).get("refreshToken").asText();

        mockMvc.perform(get("/api/v1/auth/me").with(bearer(loginAccessToken)))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/v1/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(java.util.Map.of("refreshToken", oldRefreshToken))))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/auth/me").with(bearer(refreshedAccessToken)))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/auth/logout").with(bearer(refreshedAccessToken)))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/v1/auth/me").with(bearer(refreshedAccessToken)))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/auth/me").with(bearer(registrationToken)))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void validationAndCorsPreflightReturnConsistentResponses() throws Exception {
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"not-an-email\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.email").exists())
                .andExpect(jsonPath("$.validationErrors.password").exists());

        mockMvc.perform(get("/api/v1/products").param("minPrice", "-1"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        mockMvc.perform(get("/api/v1/products").param("sort", "unknownProperty,asc"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(options("/api/v1/products")
                        .header("Origin", "http://localhost:4200")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:4200"));
    }

    private String register(String email, String password) throws Exception {
        String body = objectMapper.writeValueAsString(java.util.Map.of("email", email, "password", password));
        String response = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.password").doesNotExist())
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("accessToken").asText();
    }

    private org.springframework.test.web.servlet.request.RequestPostProcessor bearer(String token) {
        return request -> {
            request.addHeader("Authorization", "Bearer " + token);
            return request;
        };
    }

    private void assignAdmin(String email) {
        var user = userService.getUserByEmail(email);
        Role role = roleRepository.findByCode("ADMIN").orElseGet(() -> roleRepository.save(Role.builder()
                .code("ADMIN")
                .name("Administrator")
                .build()));
        UserRole assignment = UserRole.builder()
                .id(UserRoleId.builder().userId(user.getId()).roleId(role.getId()).build())
                .user(user)
                .role(role)
                .build();
        userRoleRepository.save(assignment);
    }
}