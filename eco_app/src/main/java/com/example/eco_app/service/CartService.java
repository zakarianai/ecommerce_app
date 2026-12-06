package com.example.eco_app.service;

import com.example.eco_app.entity.Cart;

import java.math.BigDecimal;
import java.util.UUID;

public interface CartService {

    Cart getOrCreateCart(UUID userId);

    Cart addProduct(UUID userId, UUID productId, int quantity);

    Cart updateItemQuantity(UUID userId, UUID cartItemId, int quantity);

    Cart removeItem(UUID userId, UUID cartItemId);

    Cart clearCart(UUID userId);

    BigDecimal calculateTotal(UUID userId);
}