package com.example.eco_app.controller;

import com.example.eco_app.dto.ApiDtoMapper;
import com.example.eco_app.dto.request.CartItemQuantityDTO;
import com.example.eco_app.dto.request.CartItemRequestDTO;
import com.example.eco_app.dto.response.CartResponseDTO;
import com.example.eco_app.service.CartService;
import com.example.eco_app.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/cart")
@Tag(name = "Cart", description = "Panier du compte authentifié")
public class CartController {

    private final CartService cartService;
    private final UserService userService;

    public CartController(CartService cartService, UserService userService) {
        this.cartService = cartService;
        this.userService = userService;
    }

    @GetMapping
    @Operation(summary = "Afficher mon panier", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponse(responseCode = "200", description = "Panier courant")
    public CartResponseDTO get(@Parameter(hidden = true) Authentication authentication) {
        UUID userId = currentUserId(authentication);
        return response(cartService.getOrCreateCart(userId), userId);
    }

    @PostMapping("/items")
    @Operation(summary = "Ajouter un produit", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponse(responseCode = "200", description = "Panier mis à jour")
    @ApiResponse(responseCode = "409", description = "Produit indisponible ou stock insuffisant")
    public CartResponseDTO addItem(@Parameter(hidden = true) Authentication authentication,
                                   @Valid @RequestBody CartItemRequestDTO request) {
        UUID userId = currentUserId(authentication);
        return response(cartService.addProduct(userId, request.productId(), request.quantity()), userId);
    }

    @PutMapping("/items/{itemId}")
    @Operation(summary = "Modifier la quantité d’un article", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponse(responseCode = "200", description = "Panier mis à jour")
    public CartResponseDTO updateItem(@Parameter(hidden = true) Authentication authentication,
                                      @PathVariable UUID itemId,
                                      @Valid @RequestBody CartItemQuantityDTO request) {
        UUID userId = currentUserId(authentication);
        return response(cartService.updateItemQuantity(userId, itemId, request.quantity()), userId);
    }

    @DeleteMapping("/items/{itemId}")
    @Operation(summary = "Supprimer un article", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponse(responseCode = "200", description = "Panier mis à jour")
    public CartResponseDTO removeItem(@Parameter(hidden = true) Authentication authentication,
                                      @PathVariable UUID itemId) {
        UUID userId = currentUserId(authentication);
        return response(cartService.removeItem(userId, itemId), userId);
    }

    @DeleteMapping("/items")
    @Operation(summary = "Vider mon panier", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponse(responseCode = "200", description = "Panier vidé")
    public CartResponseDTO clear(@Parameter(hidden = true) Authentication authentication) {
        UUID userId = currentUserId(authentication);
        return response(cartService.clearCart(userId), userId);
    }

    private CartResponseDTO response(com.example.eco_app.entity.Cart cart, UUID userId) {
        return ApiDtoMapper.toResponse(cart, cartService.calculateTotal(userId));
    }

    private UUID currentUserId(Authentication authentication) {
        return userService.getUserByEmail(authentication.getName()).getId();
    }
}