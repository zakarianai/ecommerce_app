package com.example.eco_app.repository;

import com.example.eco_app.entity.Product;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface ProductRepository extends JpaRepository<Product, UUID> {

    Optional<Product> findBySku(String sku);

    Optional<Product> findBySlug(String slug);

    Optional<Product> findBySkuIgnoreCase(String sku);

    Optional<Product> findBySlugIgnoreCase(String slug);

    boolean existsBySkuIgnoreCase(String sku);

    boolean existsBySlugIgnoreCase(String slug);

    Page<Product> findByCategory_Id(UUID categoryId, Pageable pageable);

    Page<Product> findByCategory_IdAndActiveTrue(UUID categoryId, Pageable pageable);

    Page<Product> findByActiveTrue(Pageable pageable);

    @Query("""
            select product from Product product
            where product.active = true
              and (:term is null or lower(product.name) like lower(concat('%', :term, '%'))
                or lower(product.description) like lower(concat('%', :term, '%')))
              and (:categoryId is null or product.category.id = :categoryId)
              and (:minPrice is null or product.price >= :minPrice)
              and (:maxPrice is null or product.price <= :maxPrice)
            """)
    Page<Product> findCatalogProducts(@Param("term") String term,
                                      @Param("categoryId") UUID categoryId,
                                      @Param("minPrice") java.math.BigDecimal minPrice,
                                      @Param("maxPrice") java.math.BigDecimal maxPrice,
                                      Pageable pageable);

    boolean existsByCategory_Id(UUID categoryId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select product from Product product where product.id = :id")
    Optional<Product> findByIdForUpdate(@Param("id") UUID id);

    @Query("""
            select product from Product product
            where product.active = true
              and (lower(product.name) like lower(concat('%', :term, '%'))
                or lower(product.description) like lower(concat('%', :term, '%')))
            """)
    Page<Product> searchActiveProducts(@Param("term") String term, Pageable pageable);
}