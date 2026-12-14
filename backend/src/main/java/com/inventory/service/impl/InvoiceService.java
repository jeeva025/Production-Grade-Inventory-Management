package com.inventory.service.impl;

import com.inventory.dto.request.InvoiceRequest;
import com.inventory.dto.response.InvoiceResponse;
import com.inventory.entity.*;
import com.inventory.enums.InvoiceStatus;
import com.inventory.exception.BusinessException;
import com.inventory.exception.InsufficientStockException;
import com.inventory.exception.ResourceNotFoundException;
import com.inventory.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class InvoiceService {

    private final InvoiceRepository invoiceRepository;
    private final CustomerRepository customerRepository;
    private final ProductRepository productRepository;
    private final InventoryService inventoryService;

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public InvoiceResponse create(InvoiceRequest request) {
        User currentUser = getCurrentUser();

        Customer customer = customerRepository.findById(request.getCustomerId())
                .orElseThrow(() -> new ResourceNotFoundException("Customer", request.getCustomerId()));

        // 1. Collect all product IDs and acquire pessimistic locks in one query
        List<Long> productIds = request.getLineItems().stream()
                .map(InvoiceRequest.LineItemRequest::getProductId).toList();

        Map<Long, Product> productMap = productRepository.findAllByIdWithLock(productIds)
                .stream().collect(Collectors.toMap(Product::getId, Function.identity()));

        // 2. Validate ALL items before modifying anything
        for (InvoiceRequest.LineItemRequest item : request.getLineItems()) {
            Product product = productMap.get(item.getProductId());
            if (product == null) {
                throw new ResourceNotFoundException("Product", item.getProductId());
            }
            if (!product.isActive()) {
                throw new BusinessException("Product is inactive: " + product.getName());
            }
            if (product.getStockQuantity() < item.getQuantity()) {
                throw new InsufficientStockException(product.getName(),
                        product.getStockQuantity(), item.getQuantity());
            }
        }

        // 3. Build line items and calculate totals
        List<InvoiceLineItem> lineItems = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;

        for (InvoiceRequest.LineItemRequest itemReq : request.getLineItems()) {
            Product product = productMap.get(itemReq.getProductId());
            BigDecimal discountFactor = BigDecimal.ONE.subtract(
                    itemReq.getDiscountPercent().divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP));
            BigDecimal lineTotal = itemReq.getUnitPrice()
                    .multiply(BigDecimal.valueOf(itemReq.getQuantity()))
                    .multiply(discountFactor)
                    .setScale(2, RoundingMode.HALF_UP);

            InvoiceLineItem lineItem = InvoiceLineItem.builder()
                    .product(product)
                    .quantity(itemReq.getQuantity())
                    .unitPrice(itemReq.getUnitPrice())
                    .discountPercent(itemReq.getDiscountPercent())
                    .lineTotal(lineTotal)
                    .build();
            lineItems.add(lineItem);
            subtotal = subtotal.add(lineTotal);
        }

        BigDecimal discountAmount = request.getDiscountAmount() != null
                ? request.getDiscountAmount() : BigDecimal.ZERO;
        BigDecimal taxableAmount = subtotal.subtract(discountAmount);
        BigDecimal taxRate = request.getTaxRate() != null ? request.getTaxRate() : BigDecimal.valueOf(18);
        BigDecimal taxAmount = taxableAmount.multiply(taxRate)
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        BigDecimal totalAmount = taxableAmount.add(taxAmount);

        // 4. Persist invoice
        Invoice invoice = Invoice.builder()
                .invoiceNumber(generateInvoiceNumber())
                .customer(customer)
                .createdBy(currentUser)
                .subtotal(subtotal)
                .discountAmount(discountAmount)
                .taxRate(taxRate)
                .taxAmount(taxAmount)
                .totalAmount(totalAmount)
                .status(InvoiceStatus.PENDING)
                .invoiceDate(LocalDate.now())
                .dueDate(request.getDueDate())
                .notes(request.getNotes())
                .build();

        Invoice saved = invoiceRepository.save(invoice);

        // 5. Set invoice reference on line items and save
        lineItems.forEach(li -> li.setInvoice(saved));
        saved.setLineItems(lineItems);
        invoiceRepository.save(saved);

        // 6. Deduct stock and write ledger — still in same transaction
        for (InvoiceRequest.LineItemRequest itemReq : request.getLineItems()) {
            Product product = productMap.get(itemReq.getProductId());
            inventoryService.deductStockForInvoice(product, itemReq.getQuantity(), saved.getId(), currentUser);
        }

        log.info("Invoice {} created for customer {} — total: {}",
                saved.getInvoiceNumber(), customer.getName(), totalAmount);

        return toResponse(saved);
    }

    public Page<InvoiceResponse> findAll(InvoiceStatus status, Long customerId,
                                          LocalDate from, LocalDate to, Pageable pageable) {
        return invoiceRepository.findWithFilters(status, customerId, from, to, pageable)
                .map(this::toResponse);
    }

    public InvoiceResponse findById(Long id) {
        return toResponse(invoiceRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice", id)));
    }

    @Transactional
    public InvoiceResponse updateStatus(Long id, InvoiceStatus newStatus) {
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice", id));

        if (invoice.getStatus() == InvoiceStatus.CANCELLED) {
            throw new BusinessException("Cannot change status of a cancelled invoice");
        }
        if (invoice.getStatus() == newStatus) {
            throw new BusinessException("Invoice is already " + newStatus);
        }

        // If cancelling, reverse all stock deductions
        if (newStatus == InvoiceStatus.CANCELLED) {
            inventoryService.reverseInvoiceStock(invoice.getId(), getCurrentUser());
        }

        invoice.setStatus(newStatus);
        return toResponse(invoiceRepository.save(invoice));
    }

    private String generateInvoiceNumber() {
        int year = LocalDate.now().getYear();
        // Use DB to get the next sequence value safely
        long nextSeq = invoiceRepository.count() + 1001;
        return String.format("INV-%d-%06d", year, nextSeq);
    }

    private User getCurrentUser() {
        Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        return principal instanceof User ? (User) principal : null;
    }

    public InvoiceResponse toResponse(Invoice inv) {
        List<InvoiceResponse.LineItemResponse> lineItemResponses = inv.getLineItems().stream()
                .map(li -> InvoiceResponse.LineItemResponse.builder()
                        .id(li.getId())
                        .productId(li.getProduct().getId())
                        .productName(li.getProduct().getName())
                        .productSku(li.getProduct().getSku())
                        .quantity(li.getQuantity())
                        .unitPrice(li.getUnitPrice())
                        .discountPercent(li.getDiscountPercent())
                        .lineTotal(li.getLineTotal())
                        .build())
                .toList();

        return InvoiceResponse.builder()
                .id(inv.getId())
                .invoiceNumber(inv.getInvoiceNumber())
                .customerId(inv.getCustomer().getId())
                .customerName(inv.getCustomer().getName())
                .customerEmail(inv.getCustomer().getEmail())
                .customerGstNumber(inv.getCustomer().getGstNumber())
                .createdByName(inv.getCreatedBy() != null ? inv.getCreatedBy().getName() : "")
                .lineItems(lineItemResponses)
                .subtotal(inv.getSubtotal())
                .discountAmount(inv.getDiscountAmount())
                .taxRate(inv.getTaxRate())
                .taxAmount(inv.getTaxAmount())
                .totalAmount(inv.getTotalAmount())
                .status(inv.getStatus())
                .invoiceDate(inv.getInvoiceDate())
                .dueDate(inv.getDueDate())
                .notes(inv.getNotes())
                .createdAt(inv.getCreatedAt())
                .build();
    }
}
