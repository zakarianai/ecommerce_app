package com.example.eco_app.controller;

import com.example.eco_app.dto.ApiDtoMapper;
import com.example.eco_app.dto.request.AuthRequestDTO;
import com.example.eco_app.dto.request.RefreshTokenRequestDTO;
import com.example.eco_app.dto.response.AuthResponseDTO;
import com.example.eco_app.dto.response.UserResponseDTO;
import com.example.eco_app.security.CustomUserDetails;
import com.example.eco_app.service.AuthService;
import com.example.eco_app.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication", description = "Inscription, connexion et gestion des tokens JWT")
public class AuthController {

    private final AuthService authService;
    private final UserService userService;

    public AuthController(AuthService authService, UserService userService) {
        this.authService = authService;
        this.userService = userService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Créer un compte et recevoir des tokens")
    @ApiResponse(responseCode = "201", description = "Compte créé; le rôle USER est attribué par le serveur")
    @ApiResponse(responseCode = "409", description = "Email déjà utilisé")
    public AuthResponseDTO register(@Valid @RequestBody AuthRequestDTO request) {
        return authService.register(request.email(), request.password());
    }

    @PostMapping("/login")
    @Operation(summary = "Ouvrir une session JWT")
    @ApiResponse(responseCode = "200", description = "Tokens d’accès et de renouvellement")
    @ApiResponse(responseCode = "401", description = "Identifiants incorrects")
    public AuthResponseDTO login(@Valid @RequestBody AuthRequestDTO request) {
        return authService.login(request.email(), request.password());
    }

    @PostMapping("/refresh")
    @Operation(summary = "Renouveler les tokens avec rotation du refresh token")
    @ApiResponse(responseCode = "200", description = "Nouveaux tokens; l’ancien refresh token est révoqué")
    @ApiResponse(responseCode = "401", description = "Refresh token invalide ou expiré")
    public AuthResponseDTO refresh(@Valid @RequestBody RefreshTokenRequestDTO request) {
        return authService.refresh(request.refreshToken());
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Révoquer toutes les sessions JWT du compte",
            security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponse(responseCode = "204", description = "Sessions et tokens de renouvellement révoqués")
    public void logout(@Parameter(hidden = true) Authentication authentication) {
        CustomUserDetails user = (CustomUserDetails) authentication.getPrincipal();
        authService.logout(user.getUserId());
    }

    @GetMapping("/me")
    @Operation(summary = "Afficher le compte authentifié", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponse(responseCode = "200", description = "Profil sans mot de passe ni token")
    public UserResponseDTO me(@Parameter(hidden = true) Authentication authentication) {
        return ApiDtoMapper.toResponse(userService.getUserByEmail(authentication.getName()));
    }
}