package com.example.eco_app.service.impl;

import com.example.eco_app.entity.Category;
import com.example.eco_app.entity.Product;
import com.example.eco_app.exception.DuplicateResourceException;
import com.example.eco_app.exception.InvalidOperationException;
import com.example.eco_app.exception.ResourceNotFoundException;
import com.example.eco_app.repository.CartItemRepository;
import com.example.eco_app.repository.CategoryRepository;
import com.example.eco_app.repository.OrderItemRepository;
import com.example.eco_app.repository.ProductRepository;
import com.example.eco_app.service.ProductService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Locale;
import java.util.UUID;

@Service
@Transactional
public class ProductServiceImpl implements ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final CartItemRepository cartItemRepository;
    private final OrderItemRepository orderItemRepository;

    public ProductServiceImpl(ProductRepository productRepository, CategoryRepository categoryRepository,
                              CartItemRepository cartItemRepository, OrderItemRepository orderItemRepository) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.cartItemRepository = cartItemRepository;
        this.orderItemRepository = orderItemRepository;
    }

    @Override
    public Product addProduct(Product product, UUID categoryId) {
        validateProduct(product);
        String normalizedSku = normalizeSku(product.getSku());
        ensureUniqueSku(normalizedSku, null);
        ensureUniqueSlug(product.getSlug(), null);
        product.setId(null);
        product.setCategory(getCategory(categoryId));
        product.setSku(normalizedSku);
        product.setName(product.getName().trim());
        product.setSlug(product.getSlug().trim().toLowerCase(Locale.ROOT));
        product.setDescription(normalizeOptionalText(product.getDescription()));
        product.setPrice(normalizePrice(product.getPrice()));
        return productRepository.save(product);
    }

    @Override
    public Product updateProduct(UUID productId, Product changes, UUID categoryId) {
        validateProduct(changes);
        Product product = productRepository.findByIdForUpdate(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", productId));
        String normalizedSku = normalizeSku(changes.getSku());
        ensureUniqueSku(normalizedSku, productId);
        ensureUniqueSlug(changes.getSlug(), productId);

        product.setSku(normalizedSku);
        product.setName(changes.getName().trim());
        product.setSlug(changes.getSlug().trim().toLowerCase(Locale.ROOT));
        product.setDescription(normalizeOptionalText(changes.getDescription()));
        product.setPrice(normalizePrice(changes.getPrice()));
        product.setStockQuantity(changes.getStockQuantity());
        product.setActive(changes.isActive());
        product.setCategory(getCategory(categoryId));
        return productRepository.save(product);
    }

    @Override
    public void deleteProduct(UUID productId) {
        Product product = getProduct(productId);
        if (!cartItemRepository.findByProduct_Id(productId).isEmpty()
                || !orderItemRepository.findByProduct_Id(productId).isEmpty()) {
            throw new InvalidOperationException("Product cannot be deleted while cart or order items reference it");
        }
        productRepository.delete(product);
    }

    @Override
    @Transactional(readOnly = true)
    public Product getProduct(UUID productId) {
        return productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", productId));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Product> getAllProducts(Pageable pageable) {
        return productRepository.findAll(pageable);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Product> searchProducts(String term, Pageable pageable) {
        if (term == null || term.isBlank()) {
            return productRepository.findByActiveTrue(pageable);
        }
        return productRepository.searchActiveProducts(term.trim(), pageable);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Product> getProductsByCategory(UUID categoryId, Pageable pageable) {
        getCategory(categoryId);
        return productRepository.findByCategory_IdAndActiveTrue(categoryId, pageable);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Product> searchProducts(String term, UUID categoryId, BigDecimal minPrice,
                                        BigDecimal maxPrice, Pageable pageable) {
        if (minPrice != null && minPrice.signum() < 0 || maxPrice != null && maxPrice.signum() < 0) {
            throw new InvalidOperationException("Product price filters must be zero or greater");
        }
        if (minPrice != null && maxPrice != null && minPrice.compareTo(maxPrice) > 0) {
            throw new InvalidOperationException("Minimum price cannot exceed maximum price");
        }
        if (categoryId != null) {
            getCategory(categoryId);
        }
        String normalizedTerm = term == null || term.isBlank() ? null : term.trim();
        return productRepository.findCatalogProducts(normalizedTerm, categoryId, minPrice, maxPrice, pageable);
    }

    private Category getCategory(UUID categoryId) {
        return categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category", categoryId));
    }

    private void validateProduct(Product product) {
        if (product == null) {
            throw new InvalidOperationException("Product must not be null");
        }
        requireText(product.getSku(), "Product SKU");
        requireText(product.getName(), "Product name");
        requireText(product.getSlug(), "Product slug");
        if (product.getPrice() == null || product.getPrice().signum() < 0) {
            throw new InvalidOperationException("Product price must be zero or greater");
        }
        if (product.getStockQuantity() < 0) {
            throw new InvalidOperationException("Product stock must be zero or greater");
        }
    }

    private void ensureUniqueSku(String sku, UUID currentId) {
        if (productRepository.existsBySkuIgnoreCase(sku.trim())
                && productRepository.findBySkuIgnoreCase(sku.trim())
                .map(existing -> !existing.getId().equals(currentId)).orElse(true)) {
            throw new DuplicateResourceException("Product SKU", sku);
        }
    }

    private void ensureUniqueSlug(String slug, UUID currentId) {
        if (productRepository.existsBySlugIgnoreCase(slug.trim())
                && productRepository.findBySlugIgnoreCase(slug.trim())
                .map(existing -> !existing.getId().equals(currentId)).orElse(true)) {
            throw new DuplicateResourceException("Product slug", slug);
        }
    }

    private String requireText(String value, String field) {
        if (value == null || value.isBlank()) {
            throw new InvalidOperationException(field + " must not be blank");
        }
        return value;
    }

    private BigDecimal normalizePrice(BigDecimal price) {
        return price.setScale(2, java.math.RoundingMode.HALF_UP);
    }

    private String normalizeOptionalText(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private String normalizeSku(String sku) {
        return sku.trim().toUpperCase(Locale.ROOT);
    }
}