package com.example.eco_app.service.impl;

import com.example.eco_app.entity.Address;
import com.example.eco_app.entity.Cart;
import com.example.eco_app.entity.CartItem;
import com.example.eco_app.entity.Order;
import com.example.eco_app.entity.OrderItem;
import com.example.eco_app.entity.OrderStatus;
import com.example.eco_app.entity.Product;
import com.example.eco_app.entity.User;
import com.example.eco_app.exception.InsufficientStockException;
import com.example.eco_app.exception.InvalidOperationException;
import com.example.eco_app.exception.ResourceNotFoundException;
import com.example.eco_app.repository.AddressRepository;
import com.example.eco_app.repository.CartItemRepository;
import com.example.eco_app.repository.CartRepository;
import com.example.eco_app.repository.OrderItemRepository;
import com.example.eco_app.repository.OrderRepository;
import com.example.eco_app.repository.ProductRepository;
import com.example.eco_app.repository.UserRepository;
import com.example.eco_app.service.OrderService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@Transactional
public class OrderServiceImpl implements OrderService {

    private static final Map<OrderStatus, Set<OrderStatus>> ALLOWED_TRANSITIONS = allowedTransitions();

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final AddressRepository addressRepository;

    public OrderServiceImpl(OrderRepository orderRepository, OrderItemRepository orderItemRepository,
                            CartRepository cartRepository, CartItemRepository cartItemRepository,
                            ProductRepository productRepository, UserRepository userRepository,
                            AddressRepository addressRepository) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.addressRepository = addressRepository;
    }

    @Override
    public Order createOrderFromCart(UUID userId, UUID shippingAddressId, UUID billingAddressId, String currency) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));
        if (!user.isEnabled()) {
            throw new InvalidOperationException("Disabled users cannot place orders");
        }
        Address shippingAddress = getOwnedAddress(userId, shippingAddressId);
        Address billingAddress = billingAddressId == null ? null : getOwnedAddress(userId, billingAddressId);
        String normalizedCurrency = normalizeCurrency(currency);
        Cart cart = cartRepository.findByUser_IdForUpdate(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Cart", userId));
        List<CartItem> cartItems = cartItemRepository.findByCart_Id(cart.getId());
        if (cartItems.isEmpty()) {
            throw new InvalidOperationException("Cannot create an order from an empty cart");
        }

        Map<UUID, Product> lockedProducts = new LinkedHashMap<>();
        List<CartItem> itemsInLockOrder = cartItems.stream()
                .sorted(Comparator.comparing(item -> item.getProduct().getId()))
                .toList();
        for (CartItem cartItem : itemsInLockOrder) {
            if (cartItem.getQuantity() <= 0) {
                throw new InvalidOperationException("Cart contains an invalid quantity");
            }
            UUID productId = cartItem.getProduct().getId();
            Product product = productRepository.findByIdForUpdate(productId)
                    .orElseThrow(() -> new ResourceNotFoundException("Product", productId));
            if (!product.isActive()) {
                throw new InvalidOperationException("Inactive products cannot be ordered: " + product.getName());
            }
            if (cartItem.getQuantity() > product.getStockQuantity()) {
                throw new InsufficientStockException(product.getName(), cartItem.getQuantity(), product.getStockQuantity());
            }
            lockedProducts.put(productId, product);
        }

        List<OrderItem> orderItems = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;
        for (CartItem cartItem : cartItems) {
            Product product = lockedProducts.get(cartItem.getProduct().getId());
            BigDecimal unitPrice = product.getPrice().setScale(2, java.math.RoundingMode.HALF_UP);
            subtotal = subtotal.add(unitPrice.multiply(BigDecimal.valueOf(cartItem.getQuantity())));
            product.setStockQuantity(product.getStockQuantity() - cartItem.getQuantity());
            orderItems.add(OrderItem.builder()
                    .product(product)
                    .productNameSnapshot(product.getName())
                    .skuSnapshot(product.getSku())
                    .unitPrice(unitPrice)
                    .quantity(cartItem.getQuantity())
                    .build());
        }

        BigDecimal shippingCost = BigDecimal.ZERO.setScale(2);
        BigDecimal tax = BigDecimal.ZERO.setScale(2);
        Order order = Order.builder()
                .orderNumber("ECO-" + UUID.randomUUID().toString().toUpperCase(Locale.ROOT))
                .user(user)
                .status(OrderStatus.PENDING)
                .shippingAddress(shippingAddress)
                .billingAddress(billingAddress)
                .subtotal(subtotal.setScale(2, java.math.RoundingMode.HALF_UP))
                .shippingCost(shippingCost)
                .tax(tax)
                .total(subtotal.add(shippingCost).add(tax).setScale(2, java.math.RoundingMode.HALF_UP))
                .currency(normalizedCurrency)
                .build();
        Order savedOrder = orderRepository.save(order);
        orderItems.forEach(item -> item.setOrder(savedOrder));
        savedOrder.setItems(new java.util.LinkedHashSet<>(orderItemRepository.saveAll(orderItems)));
        cartItemRepository.deleteAll(cartItems);
        cart.setItems(new java.util.LinkedHashSet<>());
        cart.setUpdatedAt(Instant.now());
        cartRepository.save(cart);
        return savedOrder;
    }

    @Override
    @Transactional(readOnly = true)
    public Order getOrder(UUID orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
        order.setItems(new java.util.LinkedHashSet<>(orderItemRepository.findByOrder_Id(orderId)));
        return order;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Order> getOrderHistory(UUID userId, Pageable pageable) {
        if (!userRepository.existsById(userId)) {
            throw new ResourceNotFoundException("User", userId);
        }
        Page<Order> orders = orderRepository.findByUser_Id(userId, pageable);
        if (orders.isEmpty()) {
            return orders;
        }
        List<UUID> orderIds = orders.getContent().stream().map(Order::getId).toList();
        Map<UUID, List<OrderItem>> itemsByOrder = orderItemRepository.findByOrder_IdIn(orderIds).stream()
                .collect(java.util.stream.Collectors.groupingBy(item -> item.getOrder().getId()));
        orders.forEach(order -> order.setItems(new java.util.LinkedHashSet<>(
                itemsByOrder.getOrDefault(order.getId(), List.of()))));
        return orders;
    }

    @Override
    public Order updateOrderStatus(UUID orderId, OrderStatus newStatus) {
        if (newStatus == null) {
            throw new InvalidOperationException("Order status must not be null");
        }
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
        order.setItems(new java.util.LinkedHashSet<>(orderItemRepository.findByOrder_Id(orderId)));
        OrderStatus currentStatus = order.getStatus();
        if (!ALLOWED_TRANSITIONS.getOrDefault(currentStatus, Set.of()).contains(newStatus)) {
            throw new InvalidOperationException("Order status transition is not allowed: " + currentStatus + " -> " + newStatus);
        }
        if (newStatus == OrderStatus.CANCELLED) {
            restoreStock(order);
        }
        order.setStatus(newStatus);
        return orderRepository.save(order);
    }

    private void restoreStock(Order order) {
        List<OrderItem> items = orderItemRepository.findByOrder_Id(order.getId()).stream()
                .sorted(Comparator.comparing(item -> item.getProduct().getId()))
                .toList();
        for (OrderItem item : items) {
            Product product = productRepository.findByIdForUpdate(item.getProduct().getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product", item.getProduct().getId()));
            try {
                product.setStockQuantity(Math.addExact(product.getStockQuantity(), item.getQuantity()));
            } catch (ArithmeticException exception) {
                throw new InvalidOperationException("Restoring order stock would exceed the supported quantity");
            }
        }
    }

    private Address getOwnedAddress(UUID userId, UUID addressId) {
        Address address = addressRepository.findById(addressId)
                .orElseThrow(() -> new ResourceNotFoundException("Address", addressId));
        if (!address.getUser().getId().equals(userId)) {
            throw new ResourceNotFoundException("Address", addressId);
        }
        return address;
    }

    private String normalizeCurrency(String currency) {
        if (currency == null || !currency.trim().matches("[A-Za-z]{3}")) {
            throw new InvalidOperationException("Currency must be a three-letter ISO code");
        }
        return currency.trim().toUpperCase(Locale.ROOT);
    }

    private static Map<OrderStatus, Set<OrderStatus>> allowedTransitions() {
        Map<OrderStatus, Set<OrderStatus>> transitions = new EnumMap<>(OrderStatus.class);
        transitions.put(OrderStatus.PENDING, Set.of(OrderStatus.CONFIRMED, OrderStatus.CANCELLED));
        transitions.put(OrderStatus.CONFIRMED, Set.of(OrderStatus.PROCESSING, OrderStatus.CANCELLED));
        transitions.put(OrderStatus.PROCESSING, Set.of(OrderStatus.SHIPPED));
        transitions.put(OrderStatus.SHIPPED, Set.of(OrderStatus.DELIVERED));
        transitions.put(OrderStatus.DELIVERED, Set.of(OrderStatus.REFUNDED));
        return Map.copyOf(transitions);
    }
}