package com.example.eco_app.service;

import com.example.eco_app.entity.Cart;
import com.example.eco_app.entity.CartItem;
import com.example.eco_app.entity.Product;
import com.example.eco_app.entity.User;
import com.example.eco_app.exception.InsufficientStockException;
import com.example.eco_app.exception.InvalidOperationException;
import com.example.eco_app.repository.CartItemRepository;
import com.example.eco_app.repository.CartRepository;
import com.example.eco_app.repository.ProductRepository;
import com.example.eco_app.repository.UserRepository;
import com.example.eco_app.service.impl.CartServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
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
class CartServiceTests {

    @Mock
    private CartRepository cartRepository;
    @Mock
    private CartItemRepository cartItemRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private ProductRepository productRepository;

    private CartService cartService;

    @BeforeEach
    void setUp() {
        cartService = new CartServiceImpl(cartRepository, cartItemRepository, userRepository, productRepository);
    }

    @Test
    void addsItemAndCalculatesTotalFromPersistedProductPrice() {
        UUID userId = UUID.randomUUID();
        UUID productId = UUID.randomUUID();
        User user = User.builder().id(userId).email("person@example.com").build();
        Cart cart = Cart.builder().id(UUID.randomUUID()).user(user).build();
        Product product = Product.builder().id(productId).name("Bottle").price(new BigDecimal("12.50"))
                .stockQuantity(5).active(true).build();
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(userRepository.findByIdForUpdate(userId)).thenReturn(Optional.of(user));
        when(cartRepository.findByUser_Id(userId)).thenReturn(Optional.of(cart));
        when(cartRepository.findByUser_IdForUpdate(userId)).thenReturn(Optional.of(cart));
        when(cartItemRepository.findByCart_Id(cart.getId())).thenReturn(List.of());
        when(productRepository.findById(productId)).thenReturn(Optional.of(product));
        when(cartItemRepository.save(any(CartItem.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(cartRepository.save(any(Cart.class))).thenAnswer(invocation -> invocation.getArgument(0));

        cartService.addProduct(userId, productId, 2);

        ArgumentCaptor<CartItem> itemCaptor = ArgumentCaptor.forClass(CartItem.class);
        verify(cartItemRepository).save(itemCaptor.capture());
        assertThat(itemCaptor.getValue().getQuantity()).isEqualTo(2);
        assertThat(itemCaptor.getValue().getProduct().getPrice()).isEqualByComparingTo("12.50");

        when(cartItemRepository.findByCart_Id(cart.getId())).thenReturn(List.of(itemCaptor.getValue()));
        assertThat(cartService.calculateTotal(userId)).isEqualByComparingTo("25.00");
    }

    @Test
    void rejectsNonPositiveQuantityAndInsufficientStock() {
        UUID userId = UUID.randomUUID();
        UUID productId = UUID.randomUUID();
        User user = User.builder().id(userId).email("person@example.com").build();
        Cart cart = Cart.builder().id(UUID.randomUUID()).user(user).build();
        Product product = Product.builder().id(productId).name("Bottle").price(BigDecimal.ONE)
                .stockQuantity(1).active(true).build();
        when(userRepository.findByIdForUpdate(userId)).thenReturn(Optional.of(user));
        when(cartRepository.findByUser_IdForUpdate(userId)).thenReturn(Optional.of(cart));
        when(cartItemRepository.findByCart_Id(cart.getId())).thenReturn(List.of());
        when(productRepository.findById(productId)).thenReturn(Optional.of(product));

        assertThatThrownBy(() -> cartService.addProduct(userId, productId, 0))
                .isInstanceOf(InvalidOperationException.class);
        assertThatThrownBy(() -> cartService.addProduct(userId, productId, 2))
                .isInstanceOf(InsufficientStockException.class);
        verify(cartItemRepository, never()).save(any(CartItem.class));
    }

    @Test
    void updatesAndRemovesAnItemOwnedByTheUser() {
        UUID userId = UUID.randomUUID();
        UUID productId = UUID.randomUUID();
        UUID itemId = UUID.randomUUID();
        User user = User.builder().id(userId).email("person@example.com").build();
        Cart cart = Cart.builder().id(UUID.randomUUID()).user(user).build();
        Product product = Product.builder().id(productId).name("Bottle").stockQuantity(5).active(true).build();
        CartItem item = CartItem.builder().id(itemId).cart(cart).product(product).quantity(1).build();
        when(userRepository.findByIdForUpdate(userId)).thenReturn(Optional.of(user));
        when(cartRepository.findByUser_IdForUpdate(userId)).thenReturn(Optional.of(cart));
        when(cartItemRepository.findByCart_Id(cart.getId()))
                .thenReturn(List.of(item), List.of(item), List.of(item), List.of());
        when(cartItemRepository.save(item)).thenReturn(item);
        when(cartRepository.save(cart)).thenReturn(cart);

        Cart updatedCart = cartService.updateItemQuantity(userId, itemId, 3);
        assertThat(item.getQuantity()).isEqualTo(3);
        assertThat(updatedCart.getItems()).contains(item);

        Cart cartAfterRemoval = cartService.removeItem(userId, itemId);

        assertThat(cartAfterRemoval.getItems()).isEmpty();
        verify(cartItemRepository).delete(item);
    }
}