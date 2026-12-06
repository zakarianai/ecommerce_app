package com.example.eco_app.dto.response;

import java.time.Instant;
import java.util.UUID;

public record AddressResponseDTO(UUID id, String label, String recipientName, String phoneNumber,
                                 String addressLine1, String addressLine2, String city, String region,
                                 String postalCode, String countryCode, boolean defaultAddress,
                                 Instant createdAt, Instant updatedAt) {
}