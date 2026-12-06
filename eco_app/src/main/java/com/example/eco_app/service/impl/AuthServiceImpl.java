package com.example.eco_app.service.impl;

import com.example.eco_app.dto.ApiDtoMapper;
import com.example.eco_app.dto.response.AuthResponseDTO;
import com.example.eco_app.entity.RefreshToken;
import com.example.eco_app.entity.Role;
import com.example.eco_app.entity.User;
import com.example.eco_app.entity.UserRole;
import com.example.eco_app.entity.UserRoleId;
import com.example.eco_app.repository.RefreshTokenRepository;
import com.example.eco_app.repository.RoleRepository;
import com.example.eco_app.repository.UserRoleRepository;
import com.example.eco_app.security.CustomUserDetails;
import com.example.eco_app.security.CustomUserDetailsService;
import com.example.eco_app.security.JwtService;
import com.example.eco_app.service.AuthService;
import com.example.eco_app.service.UserService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.HexFormat;
import java.util.UUID;

@Service
@Transactional
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
public class AuthServiceImpl implements AuthService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final String DEFAULT_ROLE_CODE = "USER";

    private final AuthenticationManager authenticationManager;
    private final CustomUserDetailsService userDetailsService;
    private final JwtService jwtService;
    private final UserService userService;
    private final RoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final long refreshExpirationMillis;

    public AuthServiceImpl(AuthenticationManager authenticationManager, CustomUserDetailsService userDetailsService,
                           JwtService jwtService, UserService userService, RoleRepository roleRepository,
                           UserRoleRepository userRoleRepository, RefreshTokenRepository refreshTokenRepository,
                           @Value("${jwt.refresh-expiration:2592000000}") long refreshExpirationMillis) {
        if (refreshExpirationMillis <= 0) {
            throw new IllegalArgumentException("JWT refresh expiration must be positive");
        }
        this.authenticationManager = authenticationManager;
        this.userDetailsService = userDetailsService;
        this.jwtService = jwtService;
        this.userService = userService;
        this.roleRepository = roleRepository;
        this.userRoleRepository = userRoleRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.refreshExpirationMillis = refreshExpirationMillis;
    }

    @Override
    public AuthResponseDTO register(String email, String password) {
        User user = userService.createUser(email, password);
        Role role = roleRepository.findByCode(DEFAULT_ROLE_CODE)
                .orElseThrow(() -> new IllegalStateException("Default USER role is not initialized"));
        userRoleRepository.save(UserRole.builder()
                .id(UserRoleId.builder().userId(user.getId()).roleId(role.getId()).build())
                .user(user)
                .role(role)
                .build());
        return authenticateAndIssue(user.getEmail(), password);
    }

    @Override
    public AuthResponseDTO login(String email, String password) {
        return authenticateAndIssue(email, password);
    }

    @Override
    public AuthResponseDTO refresh(String rawRefreshToken) {
        String tokenHash = hash(rawRefreshToken);
        RefreshToken current = refreshTokenRepository.findByTokenHashForUpdate(tokenHash)
                .filter(token -> token.getRevokedAt() == null && token.getExpiresAt().isAfter(Instant.now()))
                .orElseThrow(() -> new BadCredentialsException("Invalid or expired refresh token"));
        User user = current.getUser();
        if (!user.isEnabled()) {
            throw new BadCredentialsException("Invalid or expired refresh token");
        }

        String replacementValue = createOpaqueToken();
        RefreshToken replacement = createRefreshToken(user, replacementValue);
        current.setRevokedAt(Instant.now());
        current.setReplacedByToken(replacement);
        refreshTokenRepository.save(current);
        return createResponse(user, replacement, replacementValue);
    }

    @Override
    public void logout(UUID userId) {
        Instant revokedAt = Instant.now();
        var tokens = refreshTokenRepository.findByUser_Id(userId);
        tokens.stream().filter(token -> token.getRevokedAt() == null)
                .forEach(token -> token.setRevokedAt(revokedAt));
        refreshTokenRepository.saveAll(tokens);
    }

    private AuthResponseDTO authenticateAndIssue(String email, String password) {
        var authentication = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(email, password));
        CustomUserDetails user = (CustomUserDetails) authentication.getPrincipal();
        User entity = userService.getUser(user.getUserId());
        String rawRefreshToken = createOpaqueToken();
        RefreshToken refreshToken = createRefreshToken(entity, rawRefreshToken);
        return createResponse(entity, refreshToken, rawRefreshToken);
    }

    private RefreshToken createRefreshToken(User user, String rawToken) {
        return refreshTokenRepository.save(RefreshToken.builder()
                .user(user)
                .tokenHash(hash(rawToken))
                .expiresAt(Instant.now().plusMillis(refreshExpirationMillis))
                .build());
    }

    private AuthResponseDTO createResponse(User user, RefreshToken refreshToken, String rawRefreshToken) {
        CustomUserDetails details = userDetailsService.loadUserById(user.getId());
        String accessToken = jwtService.generateAccessToken(details, refreshToken.getId());
        return new AuthResponseDTO("Bearer", accessToken, rawRefreshToken,
                jwtService.getExpirationSeconds(), ApiDtoMapper.toResponse(user));
    }

    private String createOpaqueToken() {
        byte[] bytes = new byte[48];
        SECURE_RANDOM.nextBytes(bytes);
        return java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is unavailable", exception);
        }
    }
}