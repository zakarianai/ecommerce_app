package com.example.eco_app.service;

import com.example.eco_app.dto.response.AuthResponseDTO;

import java.util.UUID;

public interface AuthService {

    AuthResponseDTO register(String email, String password);

    AuthResponseDTO login(String email, String password);

    AuthResponseDTO refresh(String refreshToken);

    void logout(UUID userId);
}