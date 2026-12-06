package com.example.eco_app.dto.request;

import jakarta.validation.constraints.Min;

public record CartItemQuantityDTO(@Min(1) int quantity) {
}