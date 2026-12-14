package com.inventory.dto.request;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class ProductRequest {

    @NotBlank(message = "SKU is required")
    private String sku;

    @NotBlank(message = "Product name is required")
    private String name;

    private String description;

    private Long categoryId;
    private Long supplierId;

    @NotNull @DecimalMin("0.01")
    private BigDecimal unitPrice;

    @DecimalMin("0.00")
    private BigDecimal costPrice;

    @Min(0)
    private Integer stockQuantity = 0;

    @Min(0)
    private Integer lowStockThreshold = 10;

    private String unit = "pcs";
}
