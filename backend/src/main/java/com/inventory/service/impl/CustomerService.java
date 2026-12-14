package com.inventory.service.impl;

import com.inventory.dto.request.CustomerRequest;
import com.inventory.dto.response.CustomerResponse;
import com.inventory.entity.Customer;
import com.inventory.exception.DuplicateResourceException;
import com.inventory.exception.ResourceNotFoundException;
import com.inventory.repository.CustomerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CustomerService {

    private final CustomerRepository customerRepository;

    public Page<CustomerResponse> findAll(String search, Pageable pageable) {
        return customerRepository.findWithSearch(search, pageable).map(this::toResponse);
    }

    public CustomerResponse findById(Long id) {
        return toResponse(getOrThrow(id));
    }

    @Transactional
    public CustomerResponse create(CustomerRequest req) {
        if (req.getEmail() != null && customerRepository.existsByEmail(req.getEmail())) {
            throw new DuplicateResourceException("Customer email already exists: " + req.getEmail());
        }
        Customer c = Customer.builder()
                .name(req.getName()).email(req.getEmail()).phone(req.getPhone())
                .address(req.getAddress()).gstNumber(req.getGstNumber()).build();
        return toResponse(customerRepository.save(c));
    }

    @Transactional
    public CustomerResponse update(Long id, CustomerRequest req) {
        Customer c = getOrThrow(id);
        c.setName(req.getName()); c.setEmail(req.getEmail()); c.setPhone(req.getPhone());
        c.setAddress(req.getAddress()); c.setGstNumber(req.getGstNumber());
        return toResponse(customerRepository.save(c));
    }

    @Transactional
    public void delete(Long id) { customerRepository.deleteById(id); }

    private Customer getOrThrow(Long id) {
        return customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer", id));
    }

    public CustomerResponse toResponse(Customer c) {
        return CustomerResponse.builder()
                .id(c.getId()).name(c.getName()).email(c.getEmail()).phone(c.getPhone())
                .address(c.getAddress()).gstNumber(c.getGstNumber()).createdAt(c.getCreatedAt()).build();
    }
}
