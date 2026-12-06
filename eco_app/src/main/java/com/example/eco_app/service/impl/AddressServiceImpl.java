package com.example.eco_app.service.impl;

import com.example.eco_app.entity.Address;
import com.example.eco_app.entity.User;
import com.example.eco_app.exception.InvalidOperationException;
import com.example.eco_app.exception.ResourceNotFoundException;
import com.example.eco_app.repository.AddressRepository;
import com.example.eco_app.repository.UserRepository;
import com.example.eco_app.service.AddressService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class AddressServiceImpl implements AddressService {

    private final AddressRepository addressRepository;
    private final UserRepository userRepository;

    public AddressServiceImpl(AddressRepository addressRepository, UserRepository userRepository) {
        this.addressRepository = addressRepository;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Address> getAddresses(UUID userId) {
        requireUser(userId);
        return addressRepository.findByUser_Id(userId);
    }

    @Override
    public Address createAddress(UUID userId, Address address) {
        if (address == null) {
            throw new InvalidOperationException("Address must not be null");
        }
        User user = requireUser(userId);
        address.setId(null);
        address.setUser(user);
        if (address.isDefaultAddress()) {
            List<Address> existingDefaults = addressRepository.findByUser_IdAndDefaultAddressTrue(userId);
            existingDefaults.forEach(existing -> existing.setDefaultAddress(false));
            addressRepository.saveAll(existingDefaults);
        }
        return addressRepository.save(address);
    }

    private User requireUser(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));
    }
}