package com.example.eco_app.security;

import com.example.eco_app.entity.User;
import com.example.eco_app.entity.UserRole;
import com.example.eco_app.repository.RolePermissionRepository;
import com.example.eco_app.repository.UserRepository;
import com.example.eco_app.repository.UserRoleRepository;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Locale;
import java.util.UUID;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final RolePermissionRepository rolePermissionRepository;

    public CustomUserDetailsService(UserRepository userRepository, UserRoleRepository userRoleRepository,
                                    RolePermissionRepository rolePermissionRepository) {
        this.userRepository = userRepository;
        this.userRoleRepository = userRoleRepository;
        this.rolePermissionRepository = rolePermissionRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public CustomUserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        User user = userRepository.findByEmailIgnoreCase(username.trim())
                .orElseThrow(() -> new UsernameNotFoundException("Invalid email or password"));
        return toUserDetails(user);
    }

    @Transactional(readOnly = true)
    public CustomUserDetails loadUserById(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
        return toUserDetails(user);
    }

    private CustomUserDetails toUserDetails(User user) {
        var authorities = new ArrayList<SimpleGrantedAuthority>();
        for (UserRole assignment : userRoleRepository.findByUser_Id(user.getId())) {
            var role = assignment.getRole();
            String code = role.getCode().toUpperCase(Locale.ROOT);
            authorities.add(new SimpleGrantedAuthority(code.startsWith("ROLE_") ? code : "ROLE_" + code));
            rolePermissionRepository.findByRole_Id(role.getId()).stream()
                    .map(rolePermission -> rolePermission.getPermission().getCode())
                    .map(SimpleGrantedAuthority::new)
                    .forEach(authorities::add);
        }
        return new CustomUserDetails(user.getId(), user.getEmail(), user.getPasswordHash(), user.isEnabled(), authorities);
    }
}