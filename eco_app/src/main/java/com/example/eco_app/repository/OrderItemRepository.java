package com.example.eco_app.repository;

import com.example.eco_app.entity.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface OrderItemRepository extends JpaRepository<OrderItem, UUID> {

    List<OrderItem> findByOrder_Id(UUID orderId);

    List<OrderItem> findByOrder_IdIn(Collection<UUID> orderIds);

    List<OrderItem> findByProduct_Id(UUID productId);
}