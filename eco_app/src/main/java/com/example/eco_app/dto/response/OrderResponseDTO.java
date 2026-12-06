package com.example.eco_app.dto.response;

import com.example.eco_app.entity.OrderStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record OrderResponseDTO(UUID id, String orderNumber, OrderStatus status,
                               UUID shippingAddressId, UUID billingAddressId,
                               BigDecimal subtotal, BigDecimal shippingCost, BigDecimal tax,
                               BigDecimal total, String currency, Instant createdAt,
                               Instant updatedAt, List<OrderItemResponseDTO> items) {
}