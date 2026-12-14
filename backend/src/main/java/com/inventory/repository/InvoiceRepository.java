package com.inventory.repository;

import com.inventory.entity.Invoice;
import com.inventory.enums.InvoiceStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface InvoiceRepository extends JpaRepository<Invoice, Long> {

    Optional<Invoice> findByInvoiceNumber(String invoiceNumber);

    @Query("SELECT i FROM Invoice i LEFT JOIN FETCH i.customer LEFT JOIN FETCH i.createdBy WHERE i.id = :id")
    Optional<Invoice> findByIdWithDetails(@Param("id") Long id);

    @Query("SELECT i FROM Invoice i WHERE " +
           "(:status IS NULL OR i.status = :status) AND " +
           "(:customerId IS NULL OR i.customer.id = :customerId) AND " +
           "(:from IS NULL OR i.invoiceDate >= :from) AND " +
           "(:to IS NULL OR i.invoiceDate <= :to)")
    Page<Invoice> findWithFilters(@Param("status") InvoiceStatus status,
                                   @Param("customerId") Long customerId,
                                   @Param("from") LocalDate from,
                                   @Param("to") LocalDate to,
                                   Pageable pageable);

    @Query("SELECT COALESCE(SUM(i.totalAmount), 0) FROM Invoice i WHERE i.status = 'PAID' AND i.invoiceDate = :date")
    BigDecimal sumDailySales(@Param("date") LocalDate date);

    @Query("SELECT COALESCE(SUM(i.totalAmount), 0) FROM Invoice i WHERE i.status = 'PAID' AND " +
           "YEAR(i.invoiceDate) = :year AND MONTH(i.invoiceDate) = :month")
    BigDecimal sumMonthlySales(@Param("year") int year, @Param("month") int month);

    @Query("SELECT COALESCE(SUM(i.totalAmount), 0) FROM Invoice i WHERE i.status = 'PAID' AND " +
           "i.invoiceDate BETWEEN :from AND :to")
    BigDecimal sumSalesBetween(@Param("from") LocalDate from, @Param("to") LocalDate to);

    @Query("SELECT COUNT(i) FROM Invoice i WHERE i.invoiceDate = :date")
    Long countDailyInvoices(@Param("date") LocalDate date);

    @Query("SELECT i FROM Invoice i WHERE i.status = 'PAID' AND i.invoiceDate BETWEEN :from AND :to")
    List<Invoice> findPaidInvoicesBetween(@Param("from") LocalDate from, @Param("to") LocalDate to);

    @Query("SELECT MAX(i.id) FROM Invoice i WHERE i.invoiceNumber LIKE CONCAT('INV-', :year, '-%')")
    Optional<Long> findMaxInvoiceIdForYear(@Param("year") int year);
}
