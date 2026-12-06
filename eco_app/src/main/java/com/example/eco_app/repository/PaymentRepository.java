package com.example.eco_app.repository;

import com.example.eco_app.entity.Payment;
import com.example.eco_app.entity.PaymentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PaymentRepository extends JpaRepository<Payment, UUID> {

    List<Payment> findByOrder_Id(UUID orderId);

    Page<Payment> findByStatus(PaymentStatus status, Pageable pageable);
}