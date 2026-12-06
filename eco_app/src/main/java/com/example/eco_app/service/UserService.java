package com.example.eco_app.service;

import com.example.eco_app.entity.User;

import java.util.UUID;

public interface UserService {

    User createUser(String email, String rawPassword);

    User getUser(UUID userId);

    User getUserByEmail(String email);

    User updateProfile(UUID userId, String email);

    void deleteUser(UUID userId);

    boolean emailExists(String email);
}