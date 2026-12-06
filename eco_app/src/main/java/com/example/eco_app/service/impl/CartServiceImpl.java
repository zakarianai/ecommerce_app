package com.example.eco_app.service.impl;

import com.example.eco_app.entity.Cart;
import com.example.eco_app.entity.CartItem;
import com.example.eco_app.entity.Product;
import com.example.eco_app.entity.User;
import com.example.eco_app.exception.InsufficientStockException;
import com.example.eco_app.exception.InvalidOperationException;
import com.example.eco_app.exception.ResourceNotFoundException;
import com.example.eco_app.repository.CartItemRepository;
import com.example.eco_app.repository.CartRepository;
import com.example.eco_app.repository.ProductRepository;
import com.example.eco_app.repository.UserRepository;
import com.example.eco_app.service.CartService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class CartServiceImpl implements CartService {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;

    public CartServiceImpl(CartRepository cartRepository, CartItemRepository cartItemRepository,
                           UserRepository userRepository, ProductRepository productRepository) {
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
    }

    @Override
    public Cart getOrCreateCart(UUID userId) {
        User user = getUserForUpdate(userId);
        Cart cart = cartRepository.findByUser_IdForUpdate(userId).orElseGet(() -> cartRepository.save(
                Cart.builder().user(user).build()));
        return populateItems(cart);
    }

    @Override
    public Cart addProduct(UUID userId, UUID productId, int quantity) {
        validateQuantity(quantity);
        Cart cart = getOrCreateCart(userId);
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", productId));
        ensurePurchasable(product);

        List<CartItem> items = cartItemRepository.findByCart_Id(cart.getId());
        CartItem existing = items.stream()
                .filter(item -> item.getProduct().getId().equals(productId))
                .findFirst().orElse(null);
        int updatedQuantity;
        try {
            updatedQuantity = Math.addExact(existing == null ? 0 : existing.getQuantity(), quantity);
        } catch (ArithmeticException exception) {
            throw new InvalidOperationException("Requested quantity is too large");
        }
        ensureStock(product, updatedQuantity);

        if (existing == null) {
            cartItemRepository.save(CartItem.builder().cart(cart).product(product).quantity(quantity).build());
        } else {
            existing.setQuantity(updatedQuantity);
            cartItemRepository.save(existing);
        }
        return refreshCart(cart);
    }

    @Override
    public Cart updateItemQuantity(UUID userId, UUID cartItemId, int quantity) {
        validateQuantity(quantity);
        Cart cart = requireCart(userId);
        CartItem item = findCartItem(cart, cartItemId);
        ensurePurchasable(item.getProduct());
        ensureStock(item.getProduct(), quantity);
        item.setQuantity(quantity);
        cartItemRepository.save(item);
        return refreshCart(cart);
    }

    @Override
    public Cart removeItem(UUID userId, UUID cartItemId) {
        Cart cart = requireCart(userId);
        cartItemRepository.delete(findCartItem(cart, cartItemId));
        return refreshCart(cart);
    }

    @Override
    public Cart clearCart(UUID userId) {
        Cart cart = getOrCreateCart(userId);
        cartItemRepository.deleteAll(cartItemRepository.findByCart_Id(cart.getId()));
        cart.setItems(new LinkedHashSet<>());
        touch(cart);
        return cartRepository.save(cart);
    }

    @Override
    @Transactional(readOnly = true)
    public BigDecimal calculateTotal(UUID userId) {
        getUser(userId);
        return cartRepository.findByUser_Id(userId)
                .map(cart -> cartItemRepository.findByCart_Id(cart.getId()).stream()
                        .map(item -> item.getProduct().getPrice().multiply(BigDecimal.valueOf(item.getQuantity())))
                        .reduce(BigDecimal.ZERO, BigDecimal::add))
                .orElse(BigDecimal.ZERO);
    }

    private User getUser(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));
    }

    private User getUserForUpdate(UUID userId) {
        return userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));
    }

    private Cart requireCart(UUID userId) {
        getUserForUpdate(userId);
        return cartRepository.findByUser_IdForUpdate(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Cart", userId));
    }

    private CartItem findCartItem(Cart cart, UUID cartItemId) {
        return cartItemRepository.findByCart_Id(cart.getId()).stream()
                .filter(item -> item.getId().equals(cartItemId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Cart item", cartItemId));
    }

    private Cart populateItems(Cart cart) {
        cart.setItems(new LinkedHashSet<>(cartItemRepository.findByCart_Id(cart.getId())));
        return cart;
    }

    private Cart refreshCart(Cart cart) {
        touch(cart);
        cartRepository.save(cart);
        return populateItems(cart);
    }

    private void touch(Cart cart) {
        cart.setUpdatedAt(Instant.now());
    }

    private void validateQuantity(int quantity) {
        if (quantity <= 0) {
            throw new InvalidOperationException("Quantity must be greater than zero");
        }
    }

    private void ensurePurchasable(Product product) {
        if (!product.isActive()) {
            throw new InvalidOperationException("Inactive products cannot be added to a cart");
        }
    }

    private void ensureStock(Product product, int quantity) {
        if (quantity > product.getStockQuantity()) {
            throw new InsufficientStockException(product.getName(), quantity, product.getStockQuantity());
        }
    }
}