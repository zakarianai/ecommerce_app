package com.example.eco_app.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record ProductResponseDTO(UUID id, String sku, String name, String slug, String description,
                                 BigDecimal price, int stockQuantity, boolean active, UUID categoryId,
                                 Instant createdAt, Instant updatedAt) {
}