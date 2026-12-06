package com.example.eco_app.controller;

import com.example.eco_app.dto.ApiDtoMapper;
import com.example.eco_app.dto.request.ProductRequestDTO;
import com.example.eco_app.dto.response.PageResponseDTO;
import com.example.eco_app.dto.response.ProductResponseDTO;
import com.example.eco_app.entity.Product;
import com.example.eco_app.exception.ResourceNotFoundException;
import com.example.eco_app.service.ProductService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.net.URI;
import java.util.UUID;

@RestController
@Validated
@RequestMapping("/api/v1/products")
@Tag(name = "Products", description = "Catalogue, recherche, prix et stock")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping
    @Operation(summary = "Rechercher les produits actifs", description = "Prend en charge q, categoryId, minPrice, maxPrice et la pagination.")
    @ApiResponse(responseCode = "200", description = "Page de produits")
    public PageResponseDTO<ProductResponseDTO> list(
            @Parameter(description = "Recherche dans le nom et la description") @RequestParam(required = false) String q,
            @Parameter(description = "Identifiant de catégorie") @RequestParam(required = false) UUID categoryId,
            @DecimalMin("0.00") @RequestParam(required = false) BigDecimal minPrice,
            @DecimalMin("0.00") @RequestParam(required = false) BigDecimal maxPrice,
            @ParameterObject @PageableDefault(size = 20, sort = "name") Pageable pageable) {
        return PageResponseDTO.from(productService.searchProducts(q, categoryId, minPrice, maxPrice, pageable),
                ApiDtoMapper::toResponse);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Récupérer un produit")
    @ApiResponse(responseCode = "200", description = "Produit trouvé")
    @ApiResponse(responseCode = "404", description = "Produit absent ou inactif")
    public ProductResponseDTO get(@PathVariable UUID id, Authentication authentication) {
        var product = productService.getProduct(id);
        boolean admin = authentication != null && authentication.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN"));
        if (!product.isActive() && !admin) {
            throw new ResourceNotFoundException("Product", id);
        }
        return ApiDtoMapper.toResponse(product);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Créer un produit", security = @io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearerAuth"))
    @ApiResponse(responseCode = "201", description = "Produit créé")
    @ApiResponse(responseCode = "403", description = "Rôle ADMIN requis")
    public ResponseEntity<ProductResponseDTO> create(@Valid @RequestBody ProductRequestDTO request) {
        var product = productService.addProduct(toEntity(request), request.categoryId());
        return ResponseEntity.created(URI.create("/api/v1/products/" + product.getId()))
                .body(ApiDtoMapper.toResponse(product));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Modifier un produit", security = @io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearerAuth"))
    @ApiResponse(responseCode = "200", description = "Produit modifié")
    public ProductResponseDTO update(@PathVariable UUID id, @Valid @RequestBody ProductRequestDTO request) {
        return ApiDtoMapper.toResponse(productService.updateProduct(id, toEntity(request), request.categoryId()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Supprimer un produit", security = @io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearerAuth"))
    @ApiResponse(responseCode = "204", description = "Produit supprimé")
    @ApiResponse(responseCode = "409", description = "Produit référencé par un panier ou une commande")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        productService.deleteProduct(id);
        return ResponseEntity.noContent().build();
    }

    private Product toEntity(ProductRequestDTO request) {
        return Product.builder()
                .sku(request.sku())
                .name(request.name())
                .slug(request.slug())
                .description(request.description())
                .price(request.price())
                .stockQuantity(request.stockQuantity())
                .active(request.active())
                .build();
    }
}