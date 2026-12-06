package com.example.eco_app.service;

import com.example.eco_app.entity.Order;
import com.example.eco_app.entity.OrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface OrderService {

    Order createOrderFromCart(UUID userId, UUID shippingAddressId, UUID billingAddressId, String currency);

    Order getOrder(UUID orderId);

    Page<Order> getOrderHistory(UUID userId, Pageable pageable);

    Order updateOrderStatus(UUID orderId, OrderStatus newStatus);
}