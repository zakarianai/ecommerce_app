package com.example.eco_app.service;

import com.example.eco_app.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.util.UUID;

public interface ProductService {

    Product addProduct(Product product, UUID categoryId);

    Product updateProduct(UUID productId, Product changes, UUID categoryId);

    void deleteProduct(UUID productId);

    Product getProduct(UUID productId);

    Page<Product> getAllProducts(Pageable pageable);

    Page<Product> searchProducts(String term, Pageable pageable);

    Page<Product> getProductsByCategory(UUID categoryId, Pageable pageable);

    Page<Product> searchProducts(String term, UUID categoryId, BigDecimal minPrice,
                                 BigDecimal maxPrice, Pageable pageable);
}