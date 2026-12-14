package com.inventory.config;

import com.inventory.entity.*;
import com.inventory.enums.Role;
import com.inventory.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        if (userRepository.count() > 0) {
            log.info("Database already seeded. Skipping initialization.");
            return;
        }

        log.info("Seeding initial data...");

        // Users
        User admin = userRepository.save(User.builder()
                .name("Admin User").email("admin@inventory.com")
                .password(passwordEncoder.encode("admin123")).role(Role.ADMIN).build());
        userRepository.save(User.builder()
                .name("Staff User").email("staff@inventory.com")
                .password(passwordEncoder.encode("staff123")).role(Role.STAFF).build());

        // Categories
        Category electronics = categoryRepository.save(Category.builder().name("Electronics").description("Electronic devices and components").build());
        Category clothing = categoryRepository.save(Category.builder().name("Clothing").description("Apparel and accessories").build());
        Category food = categoryRepository.save(Category.builder().name("Food & Beverages").description("Edible goods").build());
        Category office = categoryRepository.save(Category.builder().name("Office Supplies").description("Stationery and office items").build());

        // Suppliers
        Supplier techCorp = supplierRepository.save(Supplier.builder()
                .name("TechCorp India").contactEmail("sales@techcorp.in")
                .phone("+91-9876543210").address("123 Tech Park, Bangalore").build());
        Supplier fashionHub = supplierRepository.save(Supplier.builder()
                .name("Fashion Hub").contactEmail("orders@fashionhub.com")
                .phone("+91-9123456789").address("45 Textile Lane, Surat").build());
        Supplier freshFoods = supplierRepository.save(Supplier.builder()
                .name("Fresh Foods Co").contactEmail("supply@freshfoods.in")
                .phone("+91-9000112233").address("78 Market Road, Chennai").build());

        // Products
        productRepository.save(Product.builder().sku("ELEC-001").name("Wireless Keyboard")
                .description("Bluetooth mechanical keyboard").category(electronics).supplier(techCorp)
                .unitPrice(new BigDecimal("2499.00")).costPrice(new BigDecimal("1800.00"))
                .stockQuantity(50).lowStockThreshold(10).unit("pcs").build());
        productRepository.save(Product.builder().sku("ELEC-002").name("USB-C Hub")
                .description("7-in-1 USB-C hub with HDMI").category(electronics).supplier(techCorp)
                .unitPrice(new BigDecimal("1599.00")).costPrice(new BigDecimal("1000.00"))
                .stockQuantity(8).lowStockThreshold(10).unit("pcs").build());
        productRepository.save(Product.builder().sku("ELEC-003").name("Wireless Mouse")
                .description("Ergonomic wireless mouse").category(electronics).supplier(techCorp)
                .unitPrice(new BigDecimal("899.00")).costPrice(new BigDecimal("600.00"))
                .stockQuantity(35).lowStockThreshold(15).unit("pcs").build());
        productRepository.save(Product.builder().sku("CLTH-001").name("Cotton T-Shirt (White)")
                .description("100% cotton round neck tee").category(clothing).supplier(fashionHub)
                .unitPrice(new BigDecimal("349.00")).costPrice(new BigDecimal("200.00"))
                .stockQuantity(120).lowStockThreshold(20).unit("pcs").build());
        productRepository.save(Product.builder().sku("CLTH-002").name("Denim Jeans")
                .description("Regular fit blue denim").category(clothing).supplier(fashionHub)
                .unitPrice(new BigDecimal("1299.00")).costPrice(new BigDecimal("800.00"))
                .stockQuantity(5).lowStockThreshold(10).unit("pcs").build());
        productRepository.save(Product.builder().sku("FOOD-001").name("Basmati Rice (5kg)")
                .description("Premium aged basmati rice").category(food).supplier(freshFoods)
                .unitPrice(new BigDecimal("450.00")).costPrice(new BigDecimal("320.00"))
                .stockQuantity(200).lowStockThreshold(30).unit("bag").build());
        productRepository.save(Product.builder().sku("FOOD-002").name("Organic Green Tea")
                .description("100 tea bags, first flush").category(food).supplier(freshFoods)
                .unitPrice(new BigDecimal("275.00")).costPrice(new BigDecimal("180.00"))
                .stockQuantity(3).lowStockThreshold(15).unit("box").build());
        productRepository.save(Product.builder().sku("OFF-001").name("A4 Paper (500 sheets)")
                .description("80 GSM premium white paper").category(office).supplier(techCorp)
                .unitPrice(new BigDecimal("299.00")).costPrice(new BigDecimal("200.00"))
                .stockQuantity(80).lowStockThreshold(20).unit("ream").build());

        // Customers
        customerRepository.save(Customer.builder().name("Raj Enterprises")
                .email("raj@enterprises.com").phone("+91-9988776655")
                .address("12 MG Road, Mumbai").gstNumber("27AABCU9603R1ZX").build());
        customerRepository.save(Customer.builder().name("Priya Tech Solutions")
                .email("priya@techsol.in").phone("+91-9876501234")
                .address("56 IT Hub, Hyderabad").gstNumber("36AACCP1234R1ZY").build());
        customerRepository.save(Customer.builder().name("Suresh Retail")
                .email("suresh@retail.com").phone("+91-9001234567")
                .address("89 Commercial Street, Delhi").gstNumber("07AAACS1234R1Z1").build());
        customerRepository.save(Customer.builder().name("Ananya Fashion House")
                .email("ananya@fashion.in").phone("+91-9111222333")
                .address("34 Fashion Street, Jaipur").build());

        log.info("✅ Data seeded successfully!");
        log.info("   Admin login: admin@inventory.com / admin123");
        log.info("   Staff login: staff@inventory.com / staff123");
    }
}
