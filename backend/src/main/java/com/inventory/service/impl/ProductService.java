package com.inventory.service.impl;

import com.inventory.dto.request.ProductRequest;
import com.inventory.dto.response.ProductResponse;
import com.inventory.entity.Category;
import com.inventory.entity.Product;
import com.inventory.entity.Supplier;
import com.inventory.exception.DuplicateResourceException;
import com.inventory.exception.ResourceNotFoundException;
import com.inventory.repository.CategoryRepository;
import com.inventory.repository.ProductRepository;
import com.inventory.repository.SupplierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final SupplierRepository supplierRepository;

    public Page<ProductResponse> findAll(String search, Long categoryId, Long supplierId, Pageable pageable) {
        return productRepository.findWithFilters(search, categoryId, supplierId, pageable)
                .map(this::toResponse);
    }

    public ProductResponse findById(Long id) {
        return toResponse(getProductOrThrow(id));
    }

    public List<ProductResponse> findLowStock() {
        return productRepository.findLowStockProducts().stream().map(this::toResponse).toList();
    }

    @Transactional
    public ProductResponse create(ProductRequest request) {
        if (productRepository.existsBySku(request.getSku())) {
            throw new DuplicateResourceException("SKU already exists: " + request.getSku());
        }
        Product product = buildProduct(new Product(), request);
        return toResponse(productRepository.save(product));
    }

    @Transactional
    public ProductResponse update(Long id, ProductRequest request) {
        Product product = getProductOrThrow(id);
        if (!product.getSku().equals(request.getSku()) && productRepository.existsBySku(request.getSku())) {
            throw new DuplicateResourceException("SKU already exists: " + request.getSku());
        }
        buildProduct(product, request);
        return toResponse(productRepository.save(product));
    }

    @Transactional
    public ProductResponse updateThreshold(Long id, Integer threshold) {
        Product product = getProductOrThrow(id);
        product.setLowStockThreshold(threshold);
        return toResponse(productRepository.save(product));
    }

    @Transactional
    public void delete(Long id) {
        Product product = getProductOrThrow(id);
        product.setActive(false);
        productRepository.save(product);
    }

    private Product buildProduct(Product product, ProductRequest req) {
        product.setSku(req.getSku());
        product.setName(req.getName());
        product.setDescription(req.getDescription());
        product.setUnitPrice(req.getUnitPrice());
        product.setCostPrice(req.getCostPrice());
        product.setUnit(req.getUnit() != null ? req.getUnit() : "pcs");
        product.setLowStockThreshold(req.getLowStockThreshold() != null ? req.getLowStockThreshold() : 10);
        if (product.getId() == null) {
            product.setStockQuantity(req.getStockQuantity() != null ? req.getStockQuantity() : 0);
        }
        if (req.getCategoryId() != null) {
            Category cat = categoryRepository.findById(req.getCategoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category", req.getCategoryId()));
            product.setCategory(cat);
        }
        if (req.getSupplierId() != null) {
            Supplier sup = supplierRepository.findById(req.getSupplierId())
                    .orElseThrow(() -> new ResourceNotFoundException("Supplier", req.getSupplierId()));
            product.setSupplier(sup);
        }
        return product;
    }

    public Product getProductOrThrow(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", id));
    }

    public ProductResponse toResponse(Product p) {
        return ProductResponse.builder()
                .id(p.getId())
                .sku(p.getSku())
                .name(p.getName())
                .description(p.getDescription())
                .categoryId(p.getCategory() != null ? p.getCategory().getId() : null)
                .categoryName(p.getCategory() != null ? p.getCategory().getName() : null)
                .supplierId(p.getSupplier() != null ? p.getSupplier().getId() : null)
                .supplierName(p.getSupplier() != null ? p.getSupplier().getName() : null)
                .unitPrice(p.getUnitPrice())
                .costPrice(p.getCostPrice())
                .stockQuantity(p.getStockQuantity())
                .lowStockThreshold(p.getLowStockThreshold())
                .unit(p.getUnit())
                .active(p.isActive())
                .lowStock(p.getStockQuantity() <= p.getLowStockThreshold())
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
                .build();
    }
}
