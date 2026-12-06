package com.example.eco_app.repository;

import com.example.eco_app.entity.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface AuditLogRepository extends JpaRepository<AuditLog, UUID> {

    Page<AuditLog> findByActorUser_Id(UUID actorUserId, Pageable pageable);

    Page<AuditLog> findByAction(String action, Pageable pageable);
}