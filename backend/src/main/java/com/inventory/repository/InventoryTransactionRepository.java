package com.inventory.repository;

import com.inventory.entity.InventoryTransaction;
import com.inventory.enums.TransactionType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface InventoryTransactionRepository extends JpaRepository<InventoryTransaction, Long> {

    Page<InventoryTransaction> findByProductIdOrderByCreatedAtDesc(Long productId, Pageable pageable);

    @Query("SELECT t FROM InventoryTransaction t WHERE " +
           "(:productId IS NULL OR t.product.id = :productId) AND " +
           "(:type IS NULL OR t.transactionType = :type) AND " +
           "(:from IS NULL OR t.createdAt >= :from) AND " +
           "(:to IS NULL OR t.createdAt <= :to)")
    Page<InventoryTransaction> findWithFilters(@Param("productId") Long productId,
                                               @Param("type") TransactionType type,
                                               @Param("from") LocalDateTime from,
                                               @Param("to") LocalDateTime to,
                                               Pageable pageable);

    List<InventoryTransaction> findByReferenceIdAndReferenceType(Long referenceId, String referenceType);

    @Query("SELECT t FROM InventoryTransaction t WHERE t.product.id = :productId ORDER BY t.createdAt DESC")
    List<InventoryTransaction> findRecentByProduct(@Param("productId") Long productId, Pageable pageable);
}
