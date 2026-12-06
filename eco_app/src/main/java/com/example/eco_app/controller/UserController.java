package com.example.eco_app.controller;

import com.example.eco_app.dto.ApiDtoMapper;
import com.example.eco_app.dto.request.UserUpdateDTO;
import com.example.eco_app.dto.response.UserResponseDTO;
import com.example.eco_app.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users")
@Tag(name = "Users", description = "Inscription et gestion du profil authentifié")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    @Operation(summary = "Afficher mon profil", security = @io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearerAuth"))
    @ApiResponse(responseCode = "200", description = "Profil authentifié")
    public UserResponseDTO getMe(@Parameter(hidden = true) Authentication authentication) {
        return ApiDtoMapper.toResponse(userService.getUserByEmail(authentication.getName()));
    }

    @PutMapping("/me")
    @Operation(summary = "Modifier mon email", security = @io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearerAuth"))
    @ApiResponse(responseCode = "200", description = "Profil modifié")
    public UserResponseDTO updateMe(@Parameter(hidden = true) Authentication authentication,
                                    @Valid @RequestBody UserUpdateDTO request) {
        var user = userService.getUserByEmail(authentication.getName());
        return ApiDtoMapper.toResponse(userService.updateProfile(user.getId(), request.email()));
    }

    @DeleteMapping("/me")
    @Operation(summary = "Désactiver mon compte", security = @io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearerAuth"))
    @ApiResponse(responseCode = "204", description = "Compte désactivé et sessions révoquées")
    public ResponseEntity<Void> deleteMe(@Parameter(hidden = true) Authentication authentication) {
        userService.deleteUser(userService.getUserByEmail(authentication.getName()).getId());
        return ResponseEntity.noContent().build();
    }
}