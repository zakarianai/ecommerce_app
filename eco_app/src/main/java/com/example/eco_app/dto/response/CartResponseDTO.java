package com.example.eco_app.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record CartResponseDTO(UUID id, List<CartItemResponseDTO> items, BigDecimal total,
                              Instant createdAt, Instant updatedAt) {
}