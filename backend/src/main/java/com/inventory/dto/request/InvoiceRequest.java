package com.inventory.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class InvoiceRequest {

    @NotNull(message = "Customer ID is required")
    private Long customerId;

    @NotNull @Valid
    @Size(min = 1, message = "At least one line item is required")
    private List<LineItemRequest> lineItems;

    @DecimalMin("0.00")
    private BigDecimal discountAmount = BigDecimal.ZERO;

    @DecimalMin("0.00") @DecimalMax("100.00")
    private BigDecimal taxRate = BigDecimal.valueOf(18);

    private LocalDate dueDate;
    private String notes;

    @Data
    public static class LineItemRequest {
        @NotNull
        private Long productId;

        @NotNull @Min(1)
        private Integer quantity;

        @NotNull @DecimalMin("0.01")
        private BigDecimal unitPrice;

        @DecimalMin("0.00") @DecimalMax("100.00")
        private BigDecimal discountPercent = BigDecimal.ZERO;
    }
}
