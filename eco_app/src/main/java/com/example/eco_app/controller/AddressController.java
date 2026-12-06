package com.example.eco_app.controller;

import com.example.eco_app.dto.ApiDtoMapper;
import com.example.eco_app.dto.request.AddressRequestDTO;
import com.example.eco_app.dto.response.AddressResponseDTO;
import com.example.eco_app.entity.Address;
import com.example.eco_app.service.AddressService;
import com.example.eco_app.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/v1/users/me/addresses")
@Tag(name = "Addresses", description = "Adresses du compte authentifié utilisées pour les commandes")
public class AddressController {

    private final AddressService addressService;
    private final UserService userService;

    public AddressController(AddressService addressService, UserService userService) {
        this.addressService = addressService;
        this.userService = userService;
    }

    @GetMapping
    @Operation(summary = "Lister mes adresses", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponse(responseCode = "200", description = "Adresses du compte authentifié")
    public List<AddressResponseDTO> list(@Parameter(hidden = true) Authentication authentication) {
        var user = userService.getUserByEmail(authentication.getName());
        return addressService.getAddresses(user.getId()).stream().map(ApiDtoMapper::toResponse).toList();
    }

    @PostMapping
    @Operation(summary = "Ajouter une adresse", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponse(responseCode = "201", description = "Adresse enregistrée")
    public ResponseEntity<AddressResponseDTO> create(@Parameter(hidden = true) Authentication authentication,
                                                     @Valid @RequestBody AddressRequestDTO request) {
        var user = userService.getUserByEmail(authentication.getName());
        Address address = Address.builder()
                .label(request.label())
                .recipientName(request.recipientName())
                .phoneNumber(request.phoneNumber())
                .addressLine1(request.addressLine1())
                .addressLine2(request.addressLine2())
                .city(request.city())
                .region(request.region())
                .postalCode(request.postalCode())
                .countryCode(request.countryCode().toUpperCase(java.util.Locale.ROOT))
                .defaultAddress(request.defaultAddress())
                .build();
        Address savedAddress = addressService.createAddress(user.getId(), address);
        return ResponseEntity.created(URI.create("/api/v1/users/me/addresses/" + savedAddress.getId()))
                .body(ApiDtoMapper.toResponse(savedAddress));
    }
}