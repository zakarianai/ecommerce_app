package com.example.eco_app.security;

import com.example.eco_app.entity.Permission;
import com.example.eco_app.entity.Role;
import com.example.eco_app.entity.RolePermission;
import com.example.eco_app.entity.RolePermissionId;
import com.example.eco_app.entity.User;
import com.example.eco_app.entity.UserRole;
import com.example.eco_app.entity.UserRoleId;
import com.example.eco_app.repository.RolePermissionRepository;
import com.example.eco_app.repository.UserRepository;
import com.example.eco_app.repository.UserRoleRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CustomUserDetailsServiceTests {

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserRoleRepository userRoleRepository;

    @Mock
    private RolePermissionRepository rolePermissionRepository;

    @Test
    void loadsAssignedRoleAndPermissionAuthorities() {
        UUID userId = UUID.randomUUID();
        UUID roleId = UUID.randomUUID();
        UUID permissionId = UUID.randomUUID();
        User user = User.builder().id(userId).email("user@example.com").passwordHash("hash").enabled(true).build();
        Role role = Role.builder().id(roleId).code("USER").name("User").build();
        UserRole userRole = UserRole.builder()
                .id(UserRoleId.builder().userId(userId).roleId(roleId).build())
                .user(user)
                .role(role)
                .build();
        Permission permission = Permission.builder().id(permissionId).code("ORDER_READ_OWN").build();
        RolePermission rolePermission = RolePermission.builder()
                .id(RolePermissionId.builder().roleId(roleId).permissionId(permissionId).build())
                .role(role)
                .permission(permission)
                .build();
        when(userRepository.findByEmailIgnoreCase(user.getEmail())).thenReturn(Optional.of(user));
        when(userRoleRepository.findByUser_Id(userId)).thenReturn(List.of(userRole));
        when(rolePermissionRepository.findByRole_Id(roleId)).thenReturn(List.of(rolePermission));

        CustomUserDetails details = new CustomUserDetailsService(
                userRepository, userRoleRepository, rolePermissionRepository).loadUserByUsername(user.getEmail());

        assertThat(details.getAuthorities()).extracting("authority")
                .contains("ROLE_USER", "ORDER_READ_OWN");
    }
}