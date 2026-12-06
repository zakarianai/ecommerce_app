package com.example.eco_app.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.util.UUID;

public record OrderRequestDTO(
        @NotNull UUID shippingAddressId,
        UUID billingAddressId,
        @NotBlank @Pattern(regexp = "(?i)[a-z]{3}") String currency) {
}