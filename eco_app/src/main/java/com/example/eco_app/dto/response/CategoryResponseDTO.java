package com.example.eco_app.dto.response;

import java.time.Instant;
import java.util.UUID;

public record CategoryResponseDTO(UUID id, String name, String slug, String description,
                                  Instant createdAt, Instant updatedAt) {
}