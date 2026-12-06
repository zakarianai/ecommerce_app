package com.example.eco_app.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RefreshTokenRequestDTO(@NotBlank @Size(max = 512) String refreshToken) {
}