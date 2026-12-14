package com.inventory.entity;

import com.inventory.enums.TransactionType;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "inventory_transactions", indexes = {
    @Index(name = "idx_inv_tx_product", columnList = "product_id"),
    @Index(name = "idx_inv_tx_created_at", columnList = "created_at"),
    @Index(name = "idx_inv_tx_type", columnList = "transaction_type"),
    @Index(name = "idx_inv_tx_reference", columnList = "reference_id, reference_type")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class InventoryTransaction extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Enumerated(EnumType.STRING)
    @Column(name = "transaction_type", nullable = false)
    private TransactionType transactionType;

    @Column(name = "quantity_change", nullable = false)
    private Integer quantityChange;

    @Column(name = "stock_before", nullable = false)
    private Integer stockBefore;

    @Column(name = "stock_after", nullable = false)
    private Integer stockAfter;

    @Column(name = "reference_id")
    private Long referenceId;

    @Column(name = "reference_type", length = 30)
    private String referenceType;

    private String notes;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by")
    private User createdBy;
}
