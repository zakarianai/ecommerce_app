package com.example.eco_app.repository;

import com.example.eco_app.entity.Address;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface AddressRepository extends JpaRepository<Address, UUID> {

    List<Address> findByUser_Id(UUID userId);

    List<Address> findByUser_IdAndDefaultAddressTrue(UUID userId);
}