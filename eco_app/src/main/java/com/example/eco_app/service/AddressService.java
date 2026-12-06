package com.example.eco_app.service;

import com.example.eco_app.entity.Address;

import java.util.List;
import java.util.UUID;

public interface AddressService {

    List<Address> getAddresses(UUID userId);

    Address createAddress(UUID userId, Address address);
}