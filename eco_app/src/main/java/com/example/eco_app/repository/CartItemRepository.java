package com.example.eco_app.repository;

import com.example.eco_app.entity.CartItem;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface CartItemRepository extends JpaRepository<CartItem, UUID> {

    @Query("select item from CartItem item join fetch item.product where item.cart.id = :cartId")
    List<CartItem> findByCart_Id(@Param("cartId") UUID cartId);

    List<CartItem> findByProduct_Id(UUID productId);
}