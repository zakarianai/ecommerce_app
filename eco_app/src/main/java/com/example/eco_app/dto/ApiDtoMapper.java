package com.example.eco_app.dto;

import com.example.eco_app.dto.response.AddressResponseDTO;
import com.example.eco_app.dto.response.CartItemResponseDTO;
import com.example.eco_app.dto.response.CartResponseDTO;
import com.example.eco_app.dto.response.CategoryResponseDTO;
import com.example.eco_app.dto.response.OrderItemResponseDTO;
import com.example.eco_app.dto.response.OrderResponseDTO;
import com.example.eco_app.dto.response.ProductResponseDTO;
import com.example.eco_app.dto.response.UserResponseDTO;
import com.example.eco_app.entity.Address;
import com.example.eco_app.entity.Cart;
import com.example.eco_app.entity.CartItem;
import com.example.eco_app.entity.Category;
import com.example.eco_app.entity.Order;
import com.example.eco_app.entity.OrderItem;
import com.example.eco_app.entity.Product;
import com.example.eco_app.entity.User;

import java.math.BigDecimal;
import java.util.List;

public final class ApiDtoMapper {

    private ApiDtoMapper() {
    }

    public static UserResponseDTO toResponse(User user) {
        return new UserResponseDTO(user.getId(), user.getEmail(), user.isEnabled(), user.getCreatedAt(), user.getUpdatedAt());
    }

    public static CategoryResponseDTO toResponse(Category category) {
        return new CategoryResponseDTO(category.getId(), category.getName(), category.getSlug(),
                category.getDescription(), category.getCreatedAt(), category.getUpdatedAt());
    }

    public static ProductResponseDTO toResponse(Product product) {
        return new ProductResponseDTO(product.getId(), product.getSku(), product.getName(), product.getSlug(),
                product.getDescription(), product.getPrice(), product.getStockQuantity(), product.isActive(),
                product.getCategory().getId(), product.getCreatedAt(), product.getUpdatedAt());
    }

    public static CartResponseDTO toResponse(Cart cart, BigDecimal total) {
        List<CartItemResponseDTO> items = cart.getItems().stream().map(ApiDtoMapper::toResponse).toList();
        return new CartResponseDTO(cart.getId(), items, total, cart.getCreatedAt(), cart.getUpdatedAt());
    }

    public static OrderResponseDTO toResponse(Order order) {
        List<OrderItemResponseDTO> items = order.getItems().stream().map(ApiDtoMapper::toResponse).toList();
        return new OrderResponseDTO(order.getId(), order.getOrderNumber(), order.getStatus(),
                order.getShippingAddress().getId(), order.getBillingAddress() == null ? null : order.getBillingAddress().getId(),
                order.getSubtotal(), order.getShippingCost(), order.getTax(), order.getTotal(), order.getCurrency(),
                order.getCreatedAt(), order.getUpdatedAt(), items);
    }

    public static AddressResponseDTO toResponse(Address address) {
        return new AddressResponseDTO(address.getId(), address.getLabel(), address.getRecipientName(),
                address.getPhoneNumber(), address.getAddressLine1(), address.getAddressLine2(), address.getCity(),
                address.getRegion(), address.getPostalCode(), address.getCountryCode(), address.isDefaultAddress(),
                address.getCreatedAt(), address.getUpdatedAt());
    }

    private static CartItemResponseDTO toResponse(CartItem item) {
        Product product = item.getProduct();
        BigDecimal unitPrice = product.getPrice();
        return new CartItemResponseDTO(item.getId(), product.getId(), product.getName(), product.getSku(),
                unitPrice, item.getQuantity(), unitPrice.multiply(BigDecimal.valueOf(item.getQuantity())));
    }

    private static OrderItemResponseDTO toResponse(OrderItem item) {
        return new OrderItemResponseDTO(item.getId(), item.getProduct().getId(), item.getProductNameSnapshot(),
                item.getSkuSnapshot(), item.getUnitPrice(), item.getQuantity(),
                item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
    }
}