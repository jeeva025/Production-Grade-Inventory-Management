package com.inventory.dto.request;

import com.inventory.enums.TransactionType;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class StockAdjustmentRequest {

    @NotNull
    private Long productId;

    @NotNull @Min(1)
    private Integer quantity;

    @NotNull
    private TransactionType type; // STOCK_IN, ADJUSTMENT, RETURN

    private String notes;
}
