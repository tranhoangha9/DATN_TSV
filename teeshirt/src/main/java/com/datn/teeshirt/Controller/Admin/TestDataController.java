package com.datn.teeshirt.Controller.Admin;

import com.datn.teeshirt.Entity.*;
import com.datn.teeshirt.Repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

@RestController
@RequestMapping("/admin/api/test-data")
public class TestDataController {

    @Autowired
    private OrderRepository orderRepository;
    
    @Autowired
    private ProductRepository productRepository;
    
    @Autowired
    private CustomerRepository customerRepository;
    
    @Autowired
    private ProductVariantRepository productVariantRepository;
    
    @Autowired
    private OrderItemRepository orderItemRepository;
    
    @Autowired
    private CategoryRepository categoryRepository;
    
    @Autowired
    private ColorRepository colorRepository;
    
    @Autowired
    private SizeRepository sizeRepository;
    
    @Autowired
    private MaterialRepository materialRepository;

    @PostMapping("/generate")
    public ResponseEntity<String> generateTestData() {
        try {
            // Tạo dữ liệu test cho dashboard
            createTestData();
            return ResponseEntity.ok("Dữ liệu test đã được tạo thành công!");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Lỗi: " + e.getMessage());
        }
    }

    private void createTestData() {
        // Tạo material
        Material material = Material.builder()
                .name("Cotton 100%")
                .build();
        materialRepository.save(material);

        // Tạo category
        Category category = Category.builder()
                .name("Áo thun")
                .build();
        categoryRepository.save(category);

        // Tạo colors
        Color black = Color.builder().name("Đen").hexCode("#000000").build();
        Color white = Color.builder().name("Trắng").hexCode("#FFFFFF").build();
        Color gray = Color.builder().name("Xám").hexCode("#808080").build();
        colorRepository.saveAll(Arrays.asList(black, white, gray));

        // Tạo sizes
        Size s = Size.builder().name("S").build();
        Size m = Size.builder().name("M").build();
        Size l = Size.builder().name("L").build();
        sizeRepository.saveAll(Arrays.asList(s, m, l));

        // Tạo product
        Product product = Product.builder()
                .name("Áo Thun In Hình Superhero")
                .description("Áo thun chất liệu cotton cao cấp")
                .shortDescription("Áo thun nam nữ thời trang")
                .basePrice(new BigDecimal("250000"))
                .status(true)
                .material(material)
                .build();
        productRepository.save(product);

        // Tạo product variants
        ProductVariant variant1 = ProductVariant.builder()
                .product(product)
                .color(black)
                .size(s)
                .quantityInStock(9)
                .price(new BigDecimal("250000"))
                .isActive(true)
                .build();

        ProductVariant variant2 = ProductVariant.builder()
                .product(product)
                .color(white)
                .size(m)
                .quantityInStock(10)
                .price(new BigDecimal("250000"))
                .isActive(true)
                .build();

        ProductVariant variant3 = ProductVariant.builder()
                .product(product)
                .color(gray)
                .size(m)
                .quantityInStock(10)
                .price(new BigDecimal("250000"))
                .isActive(true)
                .build();

        productVariantRepository.saveAll(Arrays.asList(variant1, variant2, variant3));

        // Tạo customer
        Customer customer = Customer.builder()
                .name("Nguyễn Văn A")
                .email("test@example.com")
                .password("password")
                .phone("0123456789")
                .build();
        customerRepository.save(customer);

        // Tạo orders
        Order order1 = Order.builder()
                .customer(customer)
                .totalAmount(new BigDecimal("250000"))
                .finalAmount(new BigDecimal("250000"))
                .orderType("online")
                .status("completed")
                .createdAt(LocalDateTime.now().minusDays(2))
                .build();
        orderRepository.save(order1);

        Order order2 = Order.builder()
                .customer(customer)
                .totalAmount(new BigDecimal("500000"))
                .finalAmount(new BigDecimal("500000"))
                .orderType("offline")
                .status("pending")
                .createdAt(LocalDateTime.now().minusDays(1))
                .build();
        orderRepository.save(order2);

        // Tạo order items
        OrderItem item1 = OrderItem.builder()
                .order(order1)
                .variant(variant1)
                .quantity(1)
                .price(new BigDecimal("250000"))
                .build();
        orderItemRepository.save(item1);

        OrderItem item2 = OrderItem.builder()
                .order(order2)
                .variant(variant2)
                .quantity(2)
                .price(new BigDecimal("250000"))
                .build();
        orderItemRepository.save(item2);
    }
} 