package com.example.eco_app.service;

import com.example.eco_app.entity.Address;
import com.example.eco_app.entity.Cart;
import com.example.eco_app.entity.CartItem;
import com.example.eco_app.entity.Order;
import com.example.eco_app.entity.OrderItem;
import com.example.eco_app.entity.OrderStatus;
import com.example.eco_app.entity.Product;
import com.example.eco_app.entity.User;
import com.example.eco_app.exception.InsufficientStockException;
import com.example.eco_app.exception.InvalidOperationException;
import com.example.eco_app.exception.ResourceNotFoundException;
import com.example.eco_app.repository.AddressRepository;
import com.example.eco_app.repository.CartItemRepository;
import com.example.eco_app.repository.CartRepository;
import com.example.eco_app.repository.OrderItemRepository;
import com.example.eco_app.repository.OrderRepository;
import com.example.eco_app.repository.ProductRepository;
import com.example.eco_app.repository.UserRepository;
import com.example.eco_app.service.impl.OrderServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceTests {

    @Mock
    private OrderRepository orderRepository;
    @Mock
    private OrderItemRepository orderItemRepository;
    @Mock
    private CartRepository cartRepository;
    @Mock
    private CartItemRepository cartItemRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private AddressRepository addressRepository;

    private OrderService orderService;

    @BeforeEach
    void setUp() {
        orderService = new OrderServiceImpl(orderRepository, orderItemRepository, cartRepository,
                cartItemRepository, productRepository, userRepository, addressRepository);
    }

    @Test
    void createsOrderUsingDatabasePriceAndDecrementsStock() {
        UUID userId = UUID.randomUUID();
        UUID productId = UUID.randomUUID();
        UUID addressId = UUID.randomUUID();
        User user = User.builder().id(userId).email("person@example.com").enabled(true).build();
        Address address = Address.builder().id(addressId).user(user).build();
        Product product = Product.builder().id(productId).name("Bottle").sku("B-1")
                .price(new BigDecimal("12.50")).stockQuantity(5).active(true).build();
        Cart cart = Cart.builder().id(UUID.randomUUID()).user(user).build();
        CartItem cartItem = CartItem.builder().id(UUID.randomUUID()).cart(cart).product(product).quantity(2).build();
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(addressRepository.findById(addressId)).thenReturn(Optional.of(address));
        when(cartRepository.findByUser_IdForUpdate(userId)).thenReturn(Optional.of(cart));
        when(cartItemRepository.findByCart_Id(cart.getId())).thenReturn(List.of(cartItem));
        when(productRepository.findByIdForUpdate(productId)).thenReturn(Optional.of(product));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(orderItemRepository.saveAll(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(cartRepository.save(any(Cart.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Order order = orderService.createOrderFromCart(userId, addressId, null, "eur");

        assertThat(order.getStatus()).isEqualTo(OrderStatus.PENDING);
        assertThat(order.getCurrency()).isEqualTo("EUR");
        assertThat(order.getSubtotal()).isEqualByComparingTo("25.00");
        assertThat(order.getTotal()).isEqualByComparingTo("25.00");
        assertThat(order.getItems()).hasSize(1);
        assertThat(order.getItems().iterator().next().getUnitPrice()).isEqualByComparingTo("12.50");
        assertThat(product.getStockQuantity()).isEqualTo(3);
        verify(cartItemRepository).deleteAll(List.of(cartItem));
    }

    @Test
    void rejectsCheckoutWhenStockIsInsufficient() {
        UUID userId = UUID.randomUUID();
        UUID productId = UUID.randomUUID();
        UUID addressId = UUID.randomUUID();
        User user = User.builder().id(userId).enabled(true).build();
        Address address = Address.builder().id(addressId).user(user).build();
        Product product = Product.builder().id(productId).name("Bottle").stockQuantity(1).active(true).build();
        Cart cart = Cart.builder().id(UUID.randomUUID()).user(user).build();
        CartItem cartItem = CartItem.builder().cart(cart).product(product).quantity(2).build();
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(addressRepository.findById(addressId)).thenReturn(Optional.of(address));
        when(cartRepository.findByUser_IdForUpdate(userId)).thenReturn(Optional.of(cart));
        when(cartItemRepository.findByCart_Id(cart.getId())).thenReturn(List.of(cartItem));
        when(productRepository.findByIdForUpdate(productId)).thenReturn(Optional.of(product));

        assertThatThrownBy(() -> orderService.createOrderFromCart(userId, addressId, null, "USD"))
                .isInstanceOf(InsufficientStockException.class);
        verify(orderRepository, never()).save(any(Order.class));
        verify(cartItemRepository, never()).deleteAll(List.of(cartItem));
    }

    @Test
    void cancellationRestoresStockAndInvalidTransitionIsRejected() {
        UUID orderId = UUID.randomUUID();
        UUID productId = UUID.randomUUID();
        Product product = Product.builder().id(productId).stockQuantity(2).build();
        Order order = Order.builder().id(orderId).status(OrderStatus.PENDING).build();
        OrderItem item = OrderItem.builder().order(order).product(product).quantity(3).build();
        when(orderRepository.findByIdForUpdate(orderId)).thenReturn(Optional.of(order));
        when(orderItemRepository.findByOrder_Id(orderId)).thenReturn(List.of(item));
        when(productRepository.findByIdForUpdate(productId)).thenReturn(Optional.of(product));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Order cancelled = orderService.updateOrderStatus(orderId, OrderStatus.CANCELLED);

        assertThat(cancelled.getStatus()).isEqualTo(OrderStatus.CANCELLED);
        assertThat(product.getStockQuantity()).isEqualTo(5);
        assertThatThrownBy(() -> orderService.updateOrderStatus(orderId, OrderStatus.DELIVERED))
                .isInstanceOf(InvalidOperationException.class);
    }

    @Test
    void doesNotRevealWhetherAnotherUsersAddressExists() {
        UUID userId = UUID.randomUUID();
        UUID addressId = UUID.randomUUID();
        User otherUser = User.builder().id(UUID.randomUUID()).build();
        Address address = Address.builder().id(addressId).user(otherUser).build();
        when(userRepository.findById(userId)).thenReturn(Optional.of(User.builder().id(userId).enabled(true).build()));
        when(addressRepository.findById(addressId)).thenReturn(Optional.of(address));

        assertThatThrownBy(() -> orderService.createOrderFromCart(userId, addressId, null, "EUR"))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}