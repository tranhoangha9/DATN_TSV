# Nghiên Cứu Chức Năng Tạo QR Code Cho Biến Thể Sản Phẩm

## 🎯 **Tổng Quan**

Chức năng tạo QR code cho biến thể sản phẩm sẽ giúp:
- **Quản lý kho hàng hiệu quả** - Scan QR code để tìm kiếm sản phẩm nhanh chóng
- **Bán hàng tại quầy** - Scan QR code để thêm sản phẩm vào đơn hàng
- **Theo dõi sản phẩm** - QR code chứa thông tin chi tiết về biến thể
- **Kiểm kê hàng hóa** - Dễ dàng quét và cập nhật số lượng tồn kho

## 📊 **Phân Tích Hiện Trạng**

### **1. Cấu Trúc Dữ Liệu Hiện Tại**

#### **ProductVariant Entity**
```java
@Entity
@Table(name = "Product_Variants")
public class ProductVariant {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long variantId;
    
    @Column(name = "sku", length = 50, unique = true)
    private String sku;
    
    @Column(name = "barcode", length = 50, unique = true)
    private String barcode;
    
    @Column(name = "price", nullable = false, precision = 10, scale = 2)
    private BigDecimal price;
    
    @Column(name = "quantity_in_stock", nullable = false)
    private Integer quantityInStock = 0;
    
    @ManyToOne
    @JoinColumn(name = "color_id", nullable = false)
    private Color color;
    
    @ManyToOne
    @JoinColumn(name = "size_id", nullable = false)
    private Size size;
}
```

#### **Barcode Generation Hiện Tại**
```java
private String generateBarcode() {
    String barcode;
    do {
        String timestamp = String.valueOf(System.currentTimeMillis());
        String random = String.format("%03d", (int) (Math.random() * 1000));
        barcode = "TSV" + timestamp.substring(timestamp.length() - 9) + random;
    } while (productVariantRepository.existsByBarcodeAndDeletedAtIsNull(barcode));
    return barcode;
}
```

### **2. QR Code Scanner Hiện Tại**

#### **Frontend Implementation**
```javascript
function openQRScanModal() {
  const modal = new bootstrap.Modal(document.getElementById("qrScanModal"));
  modal.show();
  
  document.getElementById("qrScanModal").addEventListener("shown.bs.modal", function () {
    if (!html5QrcodeScanner) {
      html5QrcodeScanner = new Html5Qrcode("qr-reader");
      const config = { fps: 10, qrbox: { width: 250, height: 250 } };
      
      html5QrcodeScanner.start(
        { facingMode: "environment" },
        config,
        onScanSuccess,
        onScanFailure
      );
    }
  });
}
```

## 🔧 **Giải Pháp Đề Xuất**

### **1. Thêm QR Code Generation Library**

#### **Maven Dependencies**
```xml
<!-- QR Code Generation -->
<dependency>
    <groupId>com.google.zxing</groupId>
    <artifactId>core</artifactId>
    <version>3.5.2</version>
</dependency>
<dependency>
    <groupId>com.google.zxing</groupId>
    <artifactId>javase</artifactId>
    <version>3.5.2</version>
</dependency>
```

### **2. QR Code Service**

#### **QRCodeService.java**
```java
@Service
public class QRCodeService {
    
    @Autowired
    private ProductVariantRepository productVariantRepository;
    
    /**
     * Tạo QR code cho biến thể sản phẩm
     */
    public byte[] generateQRCodeForVariant(Long variantId) throws Exception {
        ProductVariant variant = productVariantRepository.findById(variantId)
            .orElseThrow(() -> new RuntimeException("Không tìm thấy biến thể"));
        
        String qrContent = createQRContent(variant);
        return generateQRCodeImage(qrContent, 300, 300);
    }
    
    /**
     * Tạo nội dung cho QR code
     */
    private String createQRContent(ProductVariant variant) {
        StringBuilder content = new StringBuilder();
        content.append("TSV_VARIANT:").append(variant.getVariantId()).append("\n");
        content.append("SKU:").append(variant.getSku()).append("\n");
        content.append("BARCODE:").append(variant.getBarcode()).append("\n");
        content.append("PRODUCT:").append(variant.getProduct().getName()).append("\n");
        content.append("COLOR:").append(variant.getColor().getName()).append("\n");
        content.append("SIZE:").append(variant.getSize().getName()).append("\n");
        content.append("PRICE:").append(variant.getPrice()).append("\n");
        content.append("STOCK:").append(variant.getQuantityInStock());
        
        return content.toString();
    }
    
    /**
     * Tạo QR code image từ text
     */
    private byte[] generateQRCodeImage(String text, int width, int height) throws Exception {
        QRCodeWriter qrCodeWriter = new QRCodeWriter();
        BitMatrix bitMatrix = qrCodeWriter.encode(text, BarcodeFormat.QR_CODE, width, height);
        
        BufferedImage qrImage = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        for (int x = 0; x < width; x++) {
            for (int y = 0; y < height; y++) {
                qrImage.setRGB(x, y, bitMatrix.get(x, y) ? 0xFF000000 : 0xFFFFFFFF);
            }
        }
        
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ImageIO.write(qrImage, "PNG", baos);
        return baos.toByteArray();
    }
}
```

### **3. QR Code Controller**

#### **QRCodeController.java**
```java
@RestController
@RequestMapping("/api/qrcode")
public class QRCodeController {
    
    @Autowired
    private QRCodeService qrCodeService;
    
    /**
     * Tạo QR code cho một biến thể
     */
    @GetMapping("/variant/{variantId}")
    public ResponseEntity<byte[]> generateQRCodeForVariant(@PathVariable Long variantId) {
        try {
            byte[] qrCodeImage = qrCodeService.generateQRCodeForVariant(variantId);
            return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_PNG)
                .body(qrCodeImage);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
    
    /**
     * Tạo QR codes cho nhiều biến thể
     */
    @PostMapping("/variants/batch")
    public ResponseEntity<List<QRCodeData>> generateQRCodesForVariants(
            @RequestBody List<Long> variantIds) {
        try {
            List<QRCodeData> qrCodes = qrCodeService.generateQRCodesForVariants(variantIds);
            return ResponseEntity.ok(qrCodes);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
}
```

### **4. Frontend Integration**

#### **QR Code Generation JavaScript**
```javascript
class QRCodeGenerator {
    
    /**
     * Tạo QR code cho một biến thể
     */
    static async generateQRCodeForVariant(variantId) {
        try {
            const response = await fetch(`/api/qrcode/variant/${variantId}`);
            if (response.ok) {
                const blob = await response.blob();
                return URL.createObjectURL(blob);
            } else {
                throw new Error('Không thể tạo QR code');
            }
        } catch (error) {
            console.error('Lỗi tạo QR code:', error);
            throw error;
        }
    }
    
    /**
     * Tạo QR codes cho nhiều biến thể
     */
    static async generateQRCodesForVariants(variantIds) {
        try {
            const response = await fetch('/api/qrcode/variants/batch', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(variantIds)
            });
            
            if (response.ok) {
                return await response.json();
            } else {
                throw new Error('Không thể tạo QR codes');
            }
        } catch (error) {
            console.error('Lỗi tạo QR codes:', error);
            throw error;
        }
    }
}
```

## 🚀 **Implementation Plan**

### **Phase 1: Core QR Code Generation**
1. ✅ Thêm Maven dependencies cho ZXing
2. ✅ Tạo QRCodeService với các method cơ bản
3. ✅ Tạo QRCodeController với REST endpoints
4. ✅ Test QR code generation

### **Phase 2: Frontend Integration**
1. ✅ Tạo QR code generation JavaScript
2. ✅ Tạo admin interface cho QR code management
3. ✅ Tích hợp vào product management
4. ✅ Test frontend functionality

### **Phase 3: Enhanced Scanner**
1. ✅ Cải thiện QR scanner hiện tại
2. ✅ Tích hợp với counter-sale
3. ✅ Thêm error handling và user feedback
4. ✅ Test scanner functionality

## 📈 **Benefits**

### **1. Operational Efficiency**
- **Nhanh chóng**: Scan QR code thay vì tìm kiếm thủ công
- **Chính xác**: Giảm lỗi nhập liệu
- **Hiệu quả**: Tăng tốc độ bán hàng tại quầy

### **2. Inventory Management**
- **Kiểm kê nhanh**: Scan QR code để kiểm tra tồn kho
- **Theo dõi sản phẩm**: QR code chứa thông tin chi tiết
- **Quản lý kho**: Dễ dàng tìm và cập nhật thông tin sản phẩm

### **3. Customer Experience**
- **Thông tin sản phẩm**: QR code dẫn đến trang chi tiết sản phẩm
- **Mua hàng nhanh**: Scan QR code để thêm vào giỏ hàng
- **Tương tác**: QR code có thể chứa thông tin khuyến mãi

## 🧪 **Testing Strategy**

### **1. Unit Testing**
```java
@Test
public void testGenerateQRCodeForVariant() {
    byte[] qrCode = qrCodeService.generateQRCodeForVariant(1L);
    assertNotNull(qrCode);
    assertTrue(qrCode.length > 0);
}
```

### **2. Integration Testing**
```java
@Test
public void testQRCodeEndToEnd() {
    // Test complete QR code workflow
    // 1. Generate QR code
    // 2. Scan QR code
    // 3. Parse content
    // 4. Find product variant
    // 5. Add to cart
}
```

## 📋 **Conclusion**

Chức năng tạo QR code cho biến thể sản phẩm sẽ mang lại nhiều lợi ích:

1. **Cải thiện hiệu quả vận hành** - Tăng tốc độ bán hàng và quản lý kho
2. **Nâng cao trải nghiệm khách hàng** - Dễ dàng tìm kiếm và mua sản phẩm
3. **Tính linh hoạt** - Có thể tùy chỉnh theo nhu cầu cụ thể

Implementation plan được chia thành 3 phases để đảm bảo triển khai hiệu quả và ổn định. 