package com.example.eco_app.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AddressRequestDTO(
        @Size(max = 80) String label,
        @NotBlank @Size(max = 160) String recipientName,
        @Size(max = 32) String phoneNumber,
        @NotBlank @Size(max = 255) String addressLine1,
        @Size(max = 255) String addressLine2,
        @NotBlank @Size(max = 120) String city,
        @Size(max = 120) String region,
        @NotBlank @Size(max = 32) String postalCode,
        @NotBlank @Pattern(regexp = "(?i)[a-z]{2}") String countryCode,
        boolean defaultAddress) {
}