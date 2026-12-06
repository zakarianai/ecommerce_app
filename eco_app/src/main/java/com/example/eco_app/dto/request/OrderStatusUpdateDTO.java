package com.example.eco_app.dto.request;

import com.example.eco_app.entity.OrderStatus;
import jakarta.validation.constraints.NotNull;

public record OrderStatusUpdateDTO(@NotNull OrderStatus status) {
}