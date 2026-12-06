package com.example.eco_app.repository;

import com.example.eco_app.entity.Category;
import com.example.eco_app.entity.Product;
import com.example.eco_app.entity.User;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:repository-tests;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.show-sql=false"
})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class RepositoryTests {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void savesUserAndFindsItByEmail() {
        User user = User.builder()
                .email("person@example.com")
                .passwordHash("hashed-password")
                .build();

        userRepository.saveAndFlush(user);

        assertThat(userRepository.existsByEmail("person@example.com")).isTrue();
        assertThat(userRepository.findByEmail("person@example.com"))
                .hasValueSatisfying(found -> assertThat(found.getId()).isEqualTo(user.getId()));
    }

    @Test
    void savesProductWithCategoryAndSupportsPagedQueries() {
        Category category = categoryRepository.saveAndFlush(Category.builder()
                .name("Réutilisable")
                .slug("reutilisable")
                .build());
        Product product = productRepository.saveAndFlush(Product.builder()
                .sku("ECO-001")
                .name("Gourde réutilisable")
                .slug("gourde-reutilisable")
                .price(new BigDecimal("12.50"))
                .category(category)
                .build());

        Page<Product> byCategory = productRepository.findByCategory_Id(category.getId(), PageRequest.of(0, 10));
        Page<Product> bySearch = productRepository.searchActiveProducts("gourde", PageRequest.of(0, 10));

        assertThat(byCategory.getContent()).containsExactly(product);
        assertThat(byCategory.getContent().get(0).getCategory().getId()).isEqualTo(category.getId());
        assertThat(bySearch.getContent()).containsExactly(product);
    }

    @Test
    void categoryProductQueryExcludesInactiveProducts() {
        Category category = categoryRepository.saveAndFlush(Category.builder()
                .name("Seasonal")
                .slug("seasonal")
                .build());
        Product activeProduct = productRepository.saveAndFlush(Product.builder()
                .sku("ACTIVE-1")
                .name("Active item")
                .slug("active-item")
                .price(BigDecimal.ONE)
                .active(true)
                .category(category)
                .build());
        productRepository.saveAndFlush(Product.builder()
                .sku("INACTIVE-1")
                .name("Inactive item")
                .slug("inactive-item")
                .price(BigDecimal.ONE)
                .active(false)
                .category(category)
                .build());

        Page<Product> products = productRepository.findByCategory_IdAndActiveTrue(
                category.getId(), PageRequest.of(0, 10));

        assertThat(products.getContent()).containsExactly(activeProduct);
    }

    @Test
    void createsForeignKeyFromProductToCategory() {
        Integer foreignKeyCount = jdbcTemplate.queryForObject("""
                select count(*) from information_schema.table_constraints
                where table_schema = 'PUBLIC'
                  and table_name = 'PRODUCTS'
                  and constraint_type = 'FOREIGN KEY'
                """, Integer.class);

        assertThat(foreignKeyCount).isEqualTo(1);
    }
}