package com.example.eco_app.service;

import com.example.eco_app.entity.Category;
import com.example.eco_app.entity.Product;
import com.example.eco_app.exception.DuplicateResourceException;
import com.example.eco_app.exception.ResourceNotFoundException;
import com.example.eco_app.repository.CartItemRepository;
import com.example.eco_app.repository.CategoryRepository;
import com.example.eco_app.repository.OrderItemRepository;
import com.example.eco_app.repository.ProductRepository;
import com.example.eco_app.service.impl.ProductServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProductServiceTests {

    @Mock
    private ProductRepository productRepository;
    @Mock
    private CategoryRepository categoryRepository;
    @Mock
    private CartItemRepository cartItemRepository;
    @Mock
    private OrderItemRepository orderItemRepository;

    private ProductService productService;

    @BeforeEach
    void setUp() {
        productService = new ProductServiceImpl(productRepository, categoryRepository,
                cartItemRepository, orderItemRepository);
    }

    @Test
    void createsProductWithResolvedCategoryAndMoneyScale() {
        UUID categoryId = UUID.randomUUID();
        Category category = Category.builder().id(categoryId).name("Reusable").slug("reusable").build();
        Product product = Product.builder().sku(" eco-1 ").name(" Bottle ").slug(" Bottle ")
                .price(new BigDecimal("3.456")).stockQuantity(4).build();
        when(productRepository.existsBySkuIgnoreCase("ECO-1")).thenReturn(false);
        when(productRepository.existsBySlugIgnoreCase("Bottle")).thenReturn(false);
        when(categoryRepository.findById(categoryId)).thenReturn(Optional.of(category));
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Product saved = productService.addProduct(product, categoryId);

        assertThat(saved.getCategory()).isSameAs(category);
        assertThat(saved.getSku()).isEqualTo("ECO-1");
        assertThat(saved.getSlug()).isEqualTo("bottle");
        assertThat(saved.getPrice()).isEqualByComparingTo("3.46");
    }

    @Test
    void rejectsDuplicateSku() {
        Product product = Product.builder().sku("ECO-1").name("Bottle").slug("bottle")
                .price(BigDecimal.ONE).stockQuantity(1).build();
        when(productRepository.existsBySkuIgnoreCase("ECO-1")).thenReturn(true);
        when(productRepository.findBySkuIgnoreCase("ECO-1"))
                .thenReturn(Optional.of(Product.builder().id(UUID.randomUUID()).build()));

        assertThatThrownBy(() -> productService.addProduct(product, UUID.randomUUID()))
                .isInstanceOf(DuplicateResourceException.class);
    }

    @Test
    void returnsNotFoundForMissingProduct() {
        UUID productId = UUID.randomUUID();
        when(productRepository.findById(productId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> productService.getProduct(productId))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void updatesProductAndDeletesWhenNoReferencesExist() {
        UUID productId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        Category category = Category.builder().id(categoryId).build();
        Product existing = Product.builder().id(productId).sku("ECO-1").name("Old")
                .slug("old").price(BigDecimal.ONE).stockQuantity(1).build();
        Product changes = Product.builder().sku("ECO-2").name("New").slug("new")
                .price(new BigDecimal("2.00")).stockQuantity(3).active(true).build();
        when(productRepository.findById(productId)).thenReturn(Optional.of(existing));
        when(productRepository.findByIdForUpdate(productId)).thenReturn(Optional.of(existing));
        when(productRepository.existsBySkuIgnoreCase("ECO-2")).thenReturn(false);
        when(productRepository.existsBySlugIgnoreCase("new")).thenReturn(false);
        when(categoryRepository.findById(categoryId)).thenReturn(Optional.of(category));
        when(productRepository.save(existing)).thenReturn(existing);
        when(cartItemRepository.findByProduct_Id(productId)).thenReturn(java.util.List.of());
        when(orderItemRepository.findByProduct_Id(productId)).thenReturn(java.util.List.of());

        Product updated = productService.updateProduct(productId, changes, categoryId);
        productService.deleteProduct(productId);

        assertThat(updated.getName()).isEqualTo("New");
        assertThat(updated.getStockQuantity()).isEqualTo(3);
        verify(productRepository).delete(existing);
    }
}