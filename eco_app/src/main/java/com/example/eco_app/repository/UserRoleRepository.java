package com.example.eco_app.repository;

import com.example.eco_app.entity.UserRole;
import com.example.eco_app.entity.UserRoleId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface UserRoleRepository extends JpaRepository<UserRole, UserRoleId> {

    List<UserRole> findByUser_Id(UUID userId);

    List<UserRole> findByRole_Id(UUID roleId);
}