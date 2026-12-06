package com.example.eco_app.dto.response;

import java.time.Instant;
import java.util.UUID;

public record UserResponseDTO(UUID id, String email, boolean enabled,
                              Instant createdAt, Instant updatedAt) {
}