package com.example.eco_app.config;

import com.example.eco_app.entity.Role;
import com.example.eco_app.repository.RoleRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Component
public class RoleInitializer implements ApplicationRunner {

    private static final Map<String, String> DEFAULT_ROLES = Map.of(
            "USER", "User",
            "VENDOR", "Vendor",
            "ADMIN", "Administrator");

    private final RoleRepository roleRepository;

    public RoleInitializer(RoleRepository roleRepository) {
        this.roleRepository = roleRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        DEFAULT_ROLES.forEach((code, name) -> roleRepository.findByCode(code)
                .orElseGet(() -> roleRepository.save(Role.builder().code(code).name(name).build())));
    }
}