package com.inventory.service.impl;

import com.inventory.dto.request.StockAdjustmentRequest;
import com.inventory.dto.response.TransactionResponse;
import com.inventory.entity.InventoryTransaction;
import com.inventory.entity.Product;
import com.inventory.entity.User;
import com.inventory.enums.TransactionType;
import com.inventory.exception.BusinessException;
import com.inventory.exception.ResourceNotFoundException;
import com.inventory.repository.InventoryTransactionRepository;
import com.inventory.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class InventoryService {

    private final ProductRepository productRepository;
    private final InventoryTransactionRepository transactionRepository;

    @Transactional
    public TransactionResponse adjustStock(StockAdjustmentRequest request) {
        Product product = productRepository.findById(request.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Product", request.getProductId()));

        int stockBefore = product.getStockQuantity();
        int stockAfter;

        if (request.getType() == TransactionType.STOCK_IN || request.getType() == TransactionType.RETURN) {
            stockAfter = stockBefore + request.getQuantity();
        } else if (request.getType() == TransactionType.ADJUSTMENT) {
            // For ADJUSTMENT, quantity can be positive (add) or direct value
            stockAfter = stockBefore + request.getQuantity();
            if (stockAfter < 0) {
                throw new BusinessException("Adjustment would result in negative stock. Current stock: " + stockBefore);
            }
        } else {
            throw new BusinessException("Use invoice creation for STOCK_OUT transactions");
        }

        product.setStockQuantity(stockAfter);
        productRepository.save(product);

        InventoryTransaction tx = InventoryTransaction.builder()
                .product(product)
                .transactionType(request.getType())
                .quantityChange(request.getQuantity())
                .stockBefore(stockBefore)
                .stockAfter(stockAfter)
                .referenceType("MANUAL")
                .notes(request.getNotes())
                .createdBy(getCurrentUser())
                .build();

        return toResponse(transactionRepository.save(tx));
    }

    // Called internally from InvoiceService — already within a transaction
    public void deductStockForInvoice(Product product, int quantity, Long invoiceId, User user) {
        int stockBefore = product.getStockQuantity();
        int stockAfter = stockBefore - quantity;

        product.setStockQuantity(stockAfter);
        productRepository.save(product);

        InventoryTransaction tx = InventoryTransaction.builder()
                .product(product)
                .transactionType(TransactionType.STOCK_OUT)
                .quantityChange(-quantity)
                .stockBefore(stockBefore)
                .stockAfter(stockAfter)
                .referenceId(invoiceId)
                .referenceType("INVOICE")
                .createdBy(user)
                .build();

        transactionRepository.save(tx);
    }

    // Called when invoice is cancelled — reverse the stock deduction
    @Transactional
    public void reverseInvoiceStock(Long invoiceId, User user) {
        List<InventoryTransaction> txList = transactionRepository
                .findByReferenceIdAndReferenceType(invoiceId, "INVOICE");

        for (InventoryTransaction original : txList) {
            Product product = original.getProduct();
            int stockBefore = product.getStockQuantity();
            int stockAfter = stockBefore + Math.abs(original.getQuantityChange());

            product.setStockQuantity(stockAfter);
            productRepository.save(product);

            InventoryTransaction reversal = InventoryTransaction.builder()
                    .product(product)
                    .transactionType(TransactionType.RETURN)
                    .quantityChange(Math.abs(original.getQuantityChange()))
                    .stockBefore(stockBefore)
                    .stockAfter(stockAfter)
                    .referenceId(invoiceId)
                    .referenceType("INVOICE_CANCEL")
                    .notes("Reversal of invoice #" + invoiceId)
                    .createdBy(user)
                    .build();

            transactionRepository.save(reversal);
        }
    }

    public Page<TransactionResponse> getTransactions(Long productId, TransactionType type,
                                                       LocalDateTime from, LocalDateTime to,
                                                       Pageable pageable) {
        return transactionRepository.findWithFilters(productId, type, from, to, pageable)
                .map(this::toResponse);
    }

    public Page<TransactionResponse> getByProduct(Long productId, Pageable pageable) {
        return transactionRepository.findByProductIdOrderByCreatedAtDesc(productId, pageable)
                .map(this::toResponse);
    }

    @Scheduled(fixedDelay = 900_000) // every 15 minutes
    public void checkLowStock() {
        List<Product> lowStockItems = productRepository.findLowStockProducts();
        if (!lowStockItems.isEmpty()) {
            log.warn("LOW STOCK ALERT: {} product(s) below threshold:", lowStockItems.size());
            lowStockItems.forEach(p ->
                log.warn("  - {} (SKU: {}) | Stock: {} | Threshold: {}",
                        p.getName(), p.getSku(), p.getStockQuantity(), p.getLowStockThreshold()));
        }
    }

    private User getCurrentUser() {
        Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        return principal instanceof User ? (User) principal : null;
    }

    public TransactionResponse toResponse(InventoryTransaction t) {
        return TransactionResponse.builder()
                .id(t.getId())
                .productId(t.getProduct().getId())
                .productName(t.getProduct().getName())
                .productSku(t.getProduct().getSku())
                .transactionType(t.getTransactionType())
                .quantityChange(t.getQuantityChange())
                .stockBefore(t.getStockBefore())
                .stockAfter(t.getStockAfter())
                .referenceId(t.getReferenceId())
                .referenceType(t.getReferenceType())
                .notes(t.getNotes())
                .createdByName(t.getCreatedBy() != null ? t.getCreatedBy().getName() : "system")
                .createdAt(t.getCreatedAt())
                .build();
    }
}
