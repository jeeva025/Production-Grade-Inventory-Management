package com.inventory.controller;

import com.inventory.entity.Invoice;
import com.inventory.entity.InvoiceLineItem;
import com.inventory.entity.Product;
import com.inventory.repository.InvoiceRepository;
import com.inventory.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.io.ByteArrayOutputStream;
import java.io.OutputStreamWriter;
import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final InvoiceRepository invoiceRepository;
    private final ProductRepository productRepository;

    @GetMapping("/export/invoices")
    public ResponseEntity<byte[]> exportInvoices(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {

        LocalDate start = from != null ? from : LocalDate.now().minusMonths(1);
        LocalDate end = to != null ? to : LocalDate.now();

        List<Invoice> invoices = invoiceRepository.findPaidInvoicesBetween(start, end);
        byte[] csv = buildInvoicesCsv(invoices);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=invoices-" + start + "-to-" + end + ".csv")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csv);
    }

    @GetMapping("/export/inventory")
    public ResponseEntity<byte[]> exportInventory() {
        List<Product> products = productRepository.findAllActive();
        byte[] csv = buildInventoryCsv(products);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=inventory-" + LocalDate.now() + ".csv")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csv);
    }

    private byte[] buildInvoicesCsv(List<Invoice> invoices) {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        PrintWriter writer = new PrintWriter(new OutputStreamWriter(baos, StandardCharsets.UTF_8));

        // BOM for Excel UTF-8 compatibility
        writer.print('\uFEFF');
        writer.println("Invoice Number,Date,Customer,Status,Subtotal,Discount,Tax,Total");

        for (Invoice inv : invoices) {
            writer.printf("\"%s\",\"%s\",\"%s\",\"%s\",%.2f,%.2f,%.2f,%.2f%n",
                    inv.getInvoiceNumber(),
                    inv.getInvoiceDate(),
                    inv.getCustomer().getName(),
                    inv.getStatus(),
                    inv.getSubtotal(),
                    inv.getDiscountAmount(),
                    inv.getTaxAmount(),
                    inv.getTotalAmount());
        }

        writer.flush();
        return baos.toByteArray();
    }

    private byte[] buildInventoryCsv(List<Product> products) {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        PrintWriter writer = new PrintWriter(new OutputStreamWriter(baos, StandardCharsets.UTF_8));

        writer.print('\uFEFF');
        writer.println("SKU,Name,Category,Supplier,Stock Qty,Low Stock Threshold,Unit Price,Cost Price,Status");

        for (Product p : products) {
            writer.printf("\"%s\",\"%s\",\"%s\",\"%s\",%d,%d,%.2f,%.2f,\"%s\"%n",
                    p.getSku(),
                    p.getName(),
                    p.getCategory() != null ? p.getCategory().getName() : "",
                    p.getSupplier() != null ? p.getSupplier().getName() : "",
                    p.getStockQuantity(),
                    p.getLowStockThreshold(),
                    p.getUnitPrice(),
                    p.getCostPrice() != null ? p.getCostPrice() : java.math.BigDecimal.ZERO,
                    p.getStockQuantity() <= p.getLowStockThreshold() ? "LOW STOCK" : "OK");
        }

        writer.flush();
        return baos.toByteArray();
    }
}
