package com.inventory.dto.response;

import com.inventory.enums.TransactionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class TransactionResponse {
    private Long id;
    private Long productId;
    private String productName;
    private String productSku;
    private TransactionType transactionType;
    private Integer quantityChange;
    private Integer stockBefore;
    private Integer stockAfter;
    private Long referenceId;
    private String referenceType;
    private String notes;
    private String createdByName;
    private LocalDateTime createdAt;
}
