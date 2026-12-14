package com.inventory.service.impl;

import com.inventory.dto.request.SupplierRequest;
import com.inventory.dto.response.SupplierResponse;
import com.inventory.entity.Supplier;
import com.inventory.exception.DuplicateResourceException;
import com.inventory.exception.ResourceNotFoundException;
import com.inventory.repository.SupplierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SupplierService {

    private final SupplierRepository supplierRepository;

    public List<SupplierResponse> findAll() {
        return supplierRepository.findByActiveTrue().stream().map(this::toResponse).toList();
    }

    public SupplierResponse findById(Long id) {
        return toResponse(getOrThrow(id));
    }

    @Transactional
    public SupplierResponse create(SupplierRequest req) {
        if (supplierRepository.existsByName(req.getName())) {
            throw new DuplicateResourceException("Supplier already exists: " + req.getName());
        }
        Supplier s = Supplier.builder()
                .name(req.getName())
                .contactEmail(req.getContactEmail())
                .phone(req.getPhone())
                .address(req.getAddress())
                .build();
        return toResponse(supplierRepository.save(s));
    }

    @Transactional
    public SupplierResponse update(Long id, SupplierRequest req) {
        Supplier s = getOrThrow(id);
        s.setName(req.getName());
        s.setContactEmail(req.getContactEmail());
        s.setPhone(req.getPhone());
        s.setAddress(req.getAddress());
        return toResponse(supplierRepository.save(s));
    }

    @Transactional
    public void delete(Long id) {
        Supplier s = getOrThrow(id);
        s.setActive(false);
        supplierRepository.save(s);
    }

    private Supplier getOrThrow(Long id) {
        return supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier", id));
    }

    public SupplierResponse toResponse(Supplier s) {
        return SupplierResponse.builder()
                .id(s.getId()).name(s.getName()).contactEmail(s.getContactEmail())
                .phone(s.getPhone()).address(s.getAddress()).active(s.isActive())
                .createdAt(s.getCreatedAt()).build();
    }
}
