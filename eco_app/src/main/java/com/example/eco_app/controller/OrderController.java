package com.example.eco_app.controller;

import com.example.eco_app.dto.ApiDtoMapper;
import com.example.eco_app.dto.request.OrderRequestDTO;
import com.example.eco_app.dto.request.OrderStatusUpdateDTO;
import com.example.eco_app.dto.response.OrderResponseDTO;
import com.example.eco_app.dto.response.PageResponseDTO;
import com.example.eco_app.entity.Order;
import com.example.eco_app.exception.ResourceNotFoundException;
import com.example.eco_app.service.OrderService;
import com.example.eco_app.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/orders")
@Tag(name = "Orders", description = "Commandes du compte authentifié et transitions administratives")
public class OrderController {

    private final OrderService orderService;
    private final UserService userService;

    public OrderController(OrderService orderService, UserService userService) {
        this.orderService = orderService;
        this.userService = userService;
    }

    @PostMapping
    @Operation(summary = "Créer une commande depuis mon panier", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponse(responseCode = "201", description = "Commande créée; les prix et totaux sont calculés côté serveur")
    @ApiResponse(responseCode = "409", description = "Panier vide, adresse invalide ou stock insuffisant")
    public ResponseEntity<OrderResponseDTO> create(@Parameter(hidden = true) Authentication authentication,
                                                   @Valid @RequestBody OrderRequestDTO request) {
        UUID userId = currentUserId(authentication);
        Order order = orderService.createOrderFromCart(userId, request.shippingAddressId(),
                request.billingAddressId(), request.currency());
        return ResponseEntity.created(URI.create("/api/v1/orders/" + order.getId()))
                .body(ApiDtoMapper.toResponse(order));
    }

    @GetMapping
    @Operation(summary = "Consulter mon historique de commandes", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponse(responseCode = "200", description = "Page de commandes")
    public PageResponseDTO<OrderResponseDTO> list(@Parameter(hidden = true) Authentication authentication,
                                                  @ParameterObject @PageableDefault(size = 20, sort = "createdAt") Pageable pageable) {
        return PageResponseDTO.from(orderService.getOrderHistory(currentUserId(authentication), pageable),
                ApiDtoMapper::toResponse);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Récupérer une de mes commandes", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponse(responseCode = "200", description = "Commande et lignes associées")
    @ApiResponse(responseCode = "404", description = "Commande absente")
    public OrderResponseDTO get(@Parameter(hidden = true) Authentication authentication, @PathVariable UUID id) {
        UUID userId = currentUserId(authentication);
        Order order = orderService.getOrder(id);
        if (!order.getUser().getId().equals(userId)) {
            throw new ResourceNotFoundException("Order", id);
        }
        return ApiDtoMapper.toResponse(order);
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Modifier le statut d’une commande (administrateur)",
            security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponse(responseCode = "200", description = "Transition de statut appliquée")
    @ApiResponse(responseCode = "403", description = "Rôle ADMIN requis")
    @ApiResponse(responseCode = "409", description = "Transition non autorisée")
    public OrderResponseDTO updateStatus(@PathVariable UUID id,
                                         @Valid @RequestBody OrderStatusUpdateDTO request) {
        return ApiDtoMapper.toResponse(orderService.updateOrderStatus(id, request.status()));
    }

    private UUID currentUserId(Authentication authentication) {
        return userService.getUserByEmail(authentication.getName()).getId();
    }
}