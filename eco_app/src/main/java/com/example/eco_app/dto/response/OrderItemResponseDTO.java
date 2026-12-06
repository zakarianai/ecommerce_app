package com.example.eco_app.dto.response;

import java.math.BigDecimal;
import java.util.UUID;

public record OrderItemResponseDTO(UUID id, UUID productId, String productName, String sku,
                                   BigDecimal unitPrice, int quantity, BigDecimal lineTotal) {
}