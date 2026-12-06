package com.example.eco_app.repository;

import com.example.eco_app.entity.RolePermission;
import com.example.eco_app.entity.RolePermissionId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface RolePermissionRepository extends JpaRepository<RolePermission, RolePermissionId> {

    List<RolePermission> findByRole_Id(UUID roleId);

    List<RolePermission> findByPermission_Id(UUID permissionId);
}