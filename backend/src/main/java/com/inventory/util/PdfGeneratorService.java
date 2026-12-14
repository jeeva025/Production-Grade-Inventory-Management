package com.inventory.util;

import com.inventory.entity.Invoice;
import com.inventory.entity.InvoiceLineItem;
import com.itextpdf.text.*;
import com.itextpdf.text.pdf.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;

@Component
@Slf4j
public class PdfGeneratorService {

    private static final Font TITLE_FONT = new Font(Font.FontFamily.HELVETICA, 20, Font.BOLD, new BaseColor(30, 30, 30));
    private static final Font HEADER_FONT = new Font(Font.FontFamily.HELVETICA, 10, Font.BOLD, BaseColor.WHITE);
    private static final Font NORMAL_FONT = new Font(Font.FontFamily.HELVETICA, 9, Font.NORMAL, new BaseColor(50, 50, 50));
    private static final Font BOLD_FONT = new Font(Font.FontFamily.HELVETICA, 9, Font.BOLD, new BaseColor(30, 30, 30));
    private static final Font SMALL_FONT = new Font(Font.FontFamily.HELVETICA, 8, Font.NORMAL, new BaseColor(100, 100, 100));
    private static final BaseColor ACCENT = new BaseColor(59, 130, 246);
    private static final BaseColor LIGHT_GRAY = new BaseColor(248, 250, 252);
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd MMM yyyy");

    public byte[] generateInvoicePdf(Invoice invoice) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 40, 40, 40, 40);
            PdfWriter.getInstance(doc, baos);
            doc.open();

            // Header
            addHeader(doc, invoice);
            doc.add(Chunk.NEWLINE);

            // Customer + Invoice details
            addCustomerAndInvoiceDetails(doc, invoice);
            doc.add(Chunk.NEWLINE);

            // Line items table
            addLineItemsTable(doc, invoice);
            doc.add(Chunk.NEWLINE);

            // Totals
            addTotals(doc, invoice);
            doc.add(Chunk.NEWLINE);

            // Footer
            addFooter(doc, invoice);

            doc.close();
            return baos.toByteArray();
        } catch (Exception e) {
            log.error("Error generating PDF for invoice {}", invoice.getInvoiceNumber(), e);
            throw new RuntimeException("Failed to generate PDF", e);
        }
    }

    private void addHeader(Document doc, Invoice invoice) throws DocumentException {
        PdfPTable header = new PdfPTable(2);
        header.setWidthPercentage(100);
        header.setWidths(new float[]{1, 1});

        // Company name
        PdfPCell companyCell = new PdfPCell();
        companyCell.setBorder(Rectangle.NO_BORDER);
        Paragraph companyName = new Paragraph("InventoryPro", TITLE_FONT);
        Paragraph tagline = new Paragraph("Inventory Management System", SMALL_FONT);
        companyCell.addElement(companyName);
        companyCell.addElement(tagline);
        header.addCell(companyCell);

        // Invoice title
        PdfPCell invoiceCell = new PdfPCell();
        invoiceCell.setBorder(Rectangle.NO_BORDER);
        invoiceCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
        Paragraph invTitle = new Paragraph("INVOICE", new Font(Font.FontFamily.HELVETICA, 22, Font.BOLD, ACCENT));
        Paragraph invNumber = new Paragraph(invoice.getInvoiceNumber(),
                new Font(Font.FontFamily.HELVETICA, 11, Font.BOLD, new BaseColor(80, 80, 80)));
        invoiceCell.addElement(invTitle);
        invoiceCell.addElement(invNumber);
        header.addCell(invoiceCell);

        // Accent line
        PdfPCell line = new PdfPCell();
        line.setColspan(2);
        line.setBackgroundColor(ACCENT);
        line.setFixedHeight(3f);
        line.setBorder(Rectangle.NO_BORDER);
        header.addCell(line);

        doc.add(header);
    }

    private void addCustomerAndInvoiceDetails(Document doc, Invoice invoice) throws DocumentException {
        PdfPTable table = new PdfPTable(2);
        table.setWidthPercentage(100);

        // Bill To
        PdfPCell billTo = new PdfPCell();
        billTo.setBorder(Rectangle.NO_BORDER);
        billTo.addElement(new Paragraph("BILL TO", new Font(Font.FontFamily.HELVETICA, 8, Font.BOLD, ACCENT)));
        billTo.addElement(new Paragraph(invoice.getCustomer().getName(), BOLD_FONT));
        if (invoice.getCustomer().getEmail() != null)
            billTo.addElement(new Paragraph(invoice.getCustomer().getEmail(), NORMAL_FONT));
        if (invoice.getCustomer().getPhone() != null)
            billTo.addElement(new Paragraph(invoice.getCustomer().getPhone(), NORMAL_FONT));
        if (invoice.getCustomer().getAddress() != null)
            billTo.addElement(new Paragraph(invoice.getCustomer().getAddress(), NORMAL_FONT));
        if (invoice.getCustomer().getGstNumber() != null)
            billTo.addElement(new Paragraph("GST: " + invoice.getCustomer().getGstNumber(), NORMAL_FONT));
        table.addCell(billTo);

        // Invoice meta
        PdfPCell meta = new PdfPCell();
        meta.setBorder(Rectangle.NO_BORDER);
        meta.setHorizontalAlignment(Element.ALIGN_RIGHT);
        meta.addElement(new Paragraph("Invoice Date: " + invoice.getInvoiceDate().format(DATE_FMT), NORMAL_FONT));
        if (invoice.getDueDate() != null)
            meta.addElement(new Paragraph("Due Date: " + invoice.getDueDate().format(DATE_FMT), NORMAL_FONT));
        meta.addElement(new Paragraph("Status: " + invoice.getStatus().name(), BOLD_FONT));
        if (invoice.getCreatedBy() != null)
            meta.addElement(new Paragraph("Created By: " + invoice.getCreatedBy().getName(), NORMAL_FONT));
        table.addCell(meta);

        doc.add(table);
    }

    private void addLineItemsTable(Document doc, Invoice invoice) throws DocumentException {
        PdfPTable table = new PdfPTable(5);
        table.setWidthPercentage(100);
        table.setWidths(new float[]{3f, 1f, 1.5f, 1f, 1.5f});

        // Table headers
        String[] headers = {"Product", "Qty", "Unit Price", "Discount", "Total"};
        for (String h : headers) {
            PdfPCell cell = new PdfPCell(new Phrase(h, HEADER_FONT));
            cell.setBackgroundColor(ACCENT);
            cell.setPadding(7);
            cell.setBorder(Rectangle.NO_BORDER);
            cell.setHorizontalAlignment(Element.ALIGN_CENTER);
            table.addCell(cell);
        }

        // Rows
        boolean alternate = false;
        for (InvoiceLineItem item : invoice.getLineItems()) {
            BaseColor rowColor = alternate ? LIGHT_GRAY : BaseColor.WHITE;

            addCell(table, item.getProduct().getName() + "\n" + item.getProduct().getSku(),
                    Element.ALIGN_LEFT, rowColor, NORMAL_FONT);
            addCell(table, String.valueOf(item.getQuantity()), Element.ALIGN_CENTER, rowColor, NORMAL_FONT);
            addCell(table, "₹" + item.getUnitPrice(), Element.ALIGN_RIGHT, rowColor, NORMAL_FONT);
            addCell(table, item.getDiscountPercent() + "%", Element.ALIGN_CENTER, rowColor, NORMAL_FONT);
            addCell(table, "₹" + item.getLineTotal(), Element.ALIGN_RIGHT, rowColor, BOLD_FONT);

            alternate = !alternate;
        }

        doc.add(table);
    }

    private void addCell(PdfPTable table, String text, int alignment, BaseColor bg, Font font) {
        PdfPCell cell = new PdfPCell(new Phrase(text, font));
        cell.setBackgroundColor(bg);
        cell.setHorizontalAlignment(alignment);
        cell.setPadding(6);
        cell.setBorder(Rectangle.BOTTOM);
        cell.setBorderColor(new BaseColor(230, 230, 230));
        table.addCell(cell);
    }

    private void addTotals(Document doc, Invoice invoice) throws DocumentException {
        PdfPTable totals = new PdfPTable(2);
        totals.setWidthPercentage(40);
        totals.setHorizontalAlignment(Element.ALIGN_RIGHT);
        totals.setWidths(new float[]{1.5f, 1f});

        addTotalRow(totals, "Subtotal:", "₹" + invoice.getSubtotal(), false);
        if (invoice.getDiscountAmount().compareTo(java.math.BigDecimal.ZERO) > 0)
            addTotalRow(totals, "Discount:", "-₹" + invoice.getDiscountAmount(), false);
        addTotalRow(totals, "GST (" + invoice.getTaxRate() + "%):", "₹" + invoice.getTaxAmount(), false);

        // Total row with accent background
        PdfPCell labelCell = new PdfPCell(new Phrase("TOTAL:", new Font(Font.FontFamily.HELVETICA, 10, Font.BOLD, BaseColor.WHITE)));
        labelCell.setBackgroundColor(ACCENT); labelCell.setPadding(8); labelCell.setBorder(Rectangle.NO_BORDER);
        PdfPCell valueCell = new PdfPCell(new Phrase("₹" + invoice.getTotalAmount(), new Font(Font.FontFamily.HELVETICA, 10, Font.BOLD, BaseColor.WHITE)));
        valueCell.setBackgroundColor(ACCENT); valueCell.setPadding(8); valueCell.setBorder(Rectangle.NO_BORDER);
        valueCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
        totals.addCell(labelCell); totals.addCell(valueCell);

        doc.add(totals);
    }

    private void addTotalRow(PdfPTable table, String label, String value, boolean bold) {
        Font f = bold ? BOLD_FONT : NORMAL_FONT;
        PdfPCell l = new PdfPCell(new Phrase(label, f));
        l.setBorder(Rectangle.NO_BORDER); l.setPadding(4);
        PdfPCell v = new PdfPCell(new Phrase(value, f));
        v.setBorder(Rectangle.NO_BORDER); v.setPadding(4);
        v.setHorizontalAlignment(Element.ALIGN_RIGHT);
        table.addCell(l); table.addCell(v);
    }

    private void addFooter(Document doc, Invoice invoice) throws DocumentException {
        if (invoice.getNotes() != null && !invoice.getNotes().isBlank()) {
            doc.add(new Paragraph("Notes: " + invoice.getNotes(), SMALL_FONT));
            doc.add(Chunk.NEWLINE);
        }
        Paragraph footer = new Paragraph("Thank you for your business!", SMALL_FONT);
        footer.setAlignment(Element.ALIGN_CENTER);
        doc.add(footer);
    }
}
