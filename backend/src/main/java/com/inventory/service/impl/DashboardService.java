package com.inventory.service.impl;

import com.inventory.dto.response.DashboardResponse;
import com.inventory.entity.InvoiceLineItem;
import com.inventory.repository.CustomerRepository;
import com.inventory.repository.InvoiceRepository;
import com.inventory.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Month;
import java.time.format.TextStyle;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardService {

    private final InvoiceRepository invoiceRepository;
    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;

    @Cacheable(value = "dashboard-summary")
    public DashboardResponse getSummary() {
        LocalDate today = LocalDate.now();

        BigDecimal todaySales = invoiceRepository.sumDailySales(today);
        BigDecimal monthSales = invoiceRepository.sumMonthlySales(today.getYear(), today.getMonthValue());
        BigDecimal yearSales = invoiceRepository.sumSalesBetween(
                LocalDate.of(today.getYear(), 1, 1), today);
        Long todayInvoices = invoiceRepository.countDailyInvoices(today);
        Long totalProducts = productRepository.count();
        Long lowStockCount = productRepository.countLowStockProducts();
        Long totalCustomers = customerRepository.count();

        List<DashboardResponse.TopProductResponse> topProducts = getTopProducts();
        List<DashboardResponse.SalesTrendResponse> salesTrend = getMonthlySalesTrend(today.getYear());

        return DashboardResponse.builder()
                .todaySales(todaySales)
                .monthSales(monthSales)
                .yearSales(yearSales)
                .todayInvoices(todayInvoices)
                .totalProducts(totalProducts)
                .lowStockCount(lowStockCount)
                .totalCustomers(totalCustomers)
                .topProducts(topProducts)
                .salesTrend(salesTrend)
                .build();
    }

    private List<DashboardResponse.TopProductResponse> getTopProducts() {
        LocalDate from = LocalDate.now().minusDays(30);
        return invoiceRepository.findPaidInvoicesBetween(from, LocalDate.now())
                .stream()
                .flatMap(inv -> inv.getLineItems().stream())
                .collect(Collectors.groupingBy(
                        li -> li.getProduct().getId(),
                        Collectors.toList()))
                .entrySet().stream()
                .map(entry -> {
                    List<InvoiceLineItem> items = entry.getValue();
                    InvoiceLineItem first = items.get(0);
                    long totalQty = items.stream().mapToLong(InvoiceLineItem::getQuantity).sum();
                    BigDecimal revenue = items.stream()
                            .map(InvoiceLineItem::getLineTotal)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    return DashboardResponse.TopProductResponse.builder()
                            .productId(first.getProduct().getId())
                            .productName(first.getProduct().getName())
                            .sku(first.getProduct().getSku())
                            .quantitySold(totalQty)
                            .revenue(revenue)
                            .build();
                })
                .sorted(Comparator.comparing(DashboardResponse.TopProductResponse::getRevenue).reversed())
                .limit(5)
                .toList();
    }

    private List<DashboardResponse.SalesTrendResponse> getMonthlySalesTrend(int year) {
        List<DashboardResponse.SalesTrendResponse> trend = new ArrayList<>();
        for (int month = 1; month <= 12; month++) {
            BigDecimal amount = invoiceRepository.sumMonthlySales(year, month);
            String label = Month.of(month).getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
            trend.add(DashboardResponse.SalesTrendResponse.builder()
                    .label(label)
                    .amount(amount)
                    .count(0L)
                    .build());
        }
        return trend;
    }
}
