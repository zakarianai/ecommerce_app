package com.example.eco_app.service.impl;

import com.example.eco_app.entity.RefreshToken;
import com.example.eco_app.entity.User;
import com.example.eco_app.exception.DuplicateResourceException;
import com.example.eco_app.exception.InvalidOperationException;
import com.example.eco_app.exception.ResourceNotFoundException;
import com.example.eco_app.repository.RefreshTokenRepository;
import com.example.eco_app.repository.UserRepository;
import com.example.eco_app.repository.UserRoleRepository;
import com.example.eco_app.service.UserService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
@Transactional
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;

    public UserServiceImpl(UserRepository userRepository, UserRoleRepository userRoleRepository,
                          RefreshTokenRepository refreshTokenRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.userRoleRepository = userRoleRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public User createUser(String email, String rawPassword) {
        String normalizedEmail = normalizeEmail(email);
        if (rawPassword == null || rawPassword.isBlank()) {
            throw new InvalidOperationException("Password must not be blank");
        }
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateResourceException("Email", normalizedEmail);
        }

        return userRepository.save(User.builder()
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(rawPassword))
                .enabled(true)
                .build());
    }

    @Override
    @Transactional(readOnly = true)
    public User getUser(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));
    }

    @Override
    @Transactional(readOnly = true)
    public User getUserByEmail(String email) {
        String normalizedEmail = normalizeEmail(email);
        return userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User", normalizedEmail));
    }

    @Override
    public User updateProfile(UUID userId, String email) {
        User user = getUser(userId);
        String normalizedEmail = normalizeEmail(email);
        if (!user.getEmail().equalsIgnoreCase(normalizedEmail)
                && userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateResourceException("Email", normalizedEmail);
        }
        user.setEmail(normalizedEmail);
        return userRepository.save(user);
    }

    @Override
    public void deleteUser(UUID userId) {
        User user = getUser(userId);
        user.setEnabled(false);
        userRepository.save(user);

        Instant revokedAt = Instant.now();
        List<RefreshToken> tokens = refreshTokenRepository.findByUser_Id(userId);
        tokens.stream().filter(token -> token.getRevokedAt() == null)
                .forEach(token -> token.setRevokedAt(revokedAt));
        refreshTokenRepository.saveAll(tokens);
        userRoleRepository.deleteAll(userRoleRepository.findByUser_Id(userId));
    }

    @Override
    @Transactional(readOnly = true)
    public boolean emailExists(String email) {
        return userRepository.existsByEmailIgnoreCase(normalizeEmail(email));
    }

    private String normalizeEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new InvalidOperationException("Email must not be blank");
        }
        return email.trim().toLowerCase(Locale.ROOT);
    }
}