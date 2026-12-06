package com.example.eco_app.config;

import com.example.eco_app.repository.UserRepository;
import com.example.eco_app.repository.UserRoleRepository;
import com.example.eco_app.repository.RolePermissionRepository;
import com.example.eco_app.security.CustomUserDetailsService;

@Deprecated(forRemoval = true)
public final class DatabaseUserDetailsService extends CustomUserDetailsService {

    public DatabaseUserDetailsService(UserRepository userRepository, UserRoleRepository userRoleRepository,
                                      RolePermissionRepository rolePermissionRepository) {
        super(userRepository, userRoleRepository, rolePermissionRepository);
    }
}