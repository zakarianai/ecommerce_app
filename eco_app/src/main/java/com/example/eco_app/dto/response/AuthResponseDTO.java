package com.example.eco_app.dto.response;

public record AuthResponseDTO(String tokenType, String accessToken, String refreshToken,
                              long expiresIn, UserResponseDTO user) {
}