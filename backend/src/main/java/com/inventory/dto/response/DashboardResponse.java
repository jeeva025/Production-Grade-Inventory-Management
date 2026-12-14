package com.inventory.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class DashboardResponse {
    private BigDecimal todaySales;
    private BigDecimal monthSales;
    private BigDecimal yearSales;
    private Long todayInvoices;
    private Long totalProducts;
    private Long lowStockCount;
    private Long totalCustomers;
    private List<TopProductResponse> topProducts;
    private List<SalesTrendResponse> salesTrend;

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class TopProductResponse {
        private Long productId;
        private String productName;
        private String sku;
        private Long quantitySold;
        private BigDecimal revenue;
    }

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class SalesTrendResponse {
        private String label;
        private BigDecimal amount;
        private Long count;
    }
}
