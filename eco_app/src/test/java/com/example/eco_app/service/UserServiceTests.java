package com.example.eco_app.service;

import com.example.eco_app.entity.RefreshToken;
import com.example.eco_app.entity.User;
import com.example.eco_app.exception.DuplicateResourceException;
import com.example.eco_app.exception.ResourceNotFoundException;
import com.example.eco_app.repository.RefreshTokenRepository;
import com.example.eco_app.repository.UserRepository;
import com.example.eco_app.repository.UserRoleRepository;
import com.example.eco_app.service.impl.UserServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceTests {

    @Mock
    private UserRepository userRepository;
    @Mock
    private UserRoleRepository userRoleRepository;
    @Mock
    private RefreshTokenRepository refreshTokenRepository;
    @Mock
    private PasswordEncoder passwordEncoder;

    private UserService userService;

    @BeforeEach
    void setUp() {
        userService = new UserServiceImpl(userRepository, userRoleRepository, refreshTokenRepository, passwordEncoder);
    }

    @Test
    void createsUserWithNormalizedEmailAndEncodedPassword() {
        when(userRepository.existsByEmailIgnoreCase("person@example.com")).thenReturn(false);
        when(passwordEncoder.encode("secret")).thenReturn("encoded-secret");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        User user = userService.createUser(" Person@Example.com ", "secret");

        assertThat(user.getEmail()).isEqualTo("person@example.com");
        assertThat(user.getPasswordHash()).isEqualTo("encoded-secret");
        assertThat(user.isEnabled()).isTrue();
        verify(passwordEncoder).encode("secret");
    }

    @Test
    void rejectsDuplicateEmailWithoutCreatingUser() {
        when(userRepository.existsByEmailIgnoreCase("person@example.com")).thenReturn(true);

        assertThatThrownBy(() -> userService.createUser("person@example.com", "secret"))
                .isInstanceOf(DuplicateResourceException.class);
    }

    @Test
    void updatesProfileEmail() {
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).email("old@example.com").build();
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(userRepository.existsByEmailIgnoreCase("new@example.com")).thenReturn(false);
        when(userRepository.save(user)).thenReturn(user);

        User updated = userService.updateProfile(userId, "New@Example.com");

        assertThat(updated.getEmail()).isEqualTo("new@example.com");
    }

    @Test
    void deactivatesUserRevokesTokensAndRemovesRoleAssignments() {
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).email("person@example.com").enabled(true).build();
        RefreshToken token = RefreshToken.builder().user(user).tokenHash("hash").build();
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(refreshTokenRepository.findByUser_Id(userId)).thenReturn(List.of(token));
        when(userRoleRepository.findByUser_Id(userId)).thenReturn(List.of());

        userService.deleteUser(userId);

        assertThat(user.isEnabled()).isFalse();
        assertThat(token.getRevokedAt()).isNotNull();
        verify(userRepository).save(user);
        verify(refreshTokenRepository).saveAll(List.of(token));
        verify(userRoleRepository).deleteAll(List.of());
    }

    @Test
    void raisesNotFoundForMissingUser() {
        UUID userId = UUID.randomUUID();
        when(userRepository.findById(userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userService.getUser(userId))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}