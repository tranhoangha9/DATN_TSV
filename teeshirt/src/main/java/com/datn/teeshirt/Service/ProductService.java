package com.datn.teeshirt.Service;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.Comparator;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.datn.teeshirt.DTO.CategoryDTO;
import com.datn.teeshirt.DTO.ProductDTO;
import com.datn.teeshirt.DTO.ProductImageDTO;
import com.datn.teeshirt.DTO.ProductVariantDTO;
import com.datn.teeshirt.Entity.Category;
import com.datn.teeshirt.Entity.Product;
import com.datn.teeshirt.Entity.ProductCategory;
import com.datn.teeshirt.Entity.ProductImage;
import com.datn.teeshirt.Entity.OrderItem;
import com.datn.teeshirt.Entity.ProductVariant;
import com.datn.teeshirt.Entity.Promotion;
import com.datn.teeshirt.Entity.PromotionProduct;
import com.datn.teeshirt.Entity.PromotionCategory;
import com.datn.teeshirt.Entity.ReturnRequest;
import com.datn.teeshirt.Repository.CategoryRepository;
import com.datn.teeshirt.Repository.ColorRepository;
import com.datn.teeshirt.Repository.MaterialRepository;
import com.datn.teeshirt.Repository.OrderItemRepository;
import com.datn.teeshirt.Repository.ProductCategoryRepository;
import com.datn.teeshirt.Repository.ReturnRequestRepository;
import com.datn.teeshirt.Repository.ProductImageRepository;
import com.datn.teeshirt.Repository.ProductRepository;
import com.datn.teeshirt.Repository.ProductVariantRepository;
import com.datn.teeshirt.Repository.PromotionProductRepository;
import com.datn.teeshirt.Repository.PromotionCategoryRepository;
import com.datn.teeshirt.Repository.SizeRepository;
import com.datn.teeshirt.DTO.FrontendProductDTO;
import com.datn.teeshirt.Utils.ValidationUtils;

@Service
public class ProductService {
    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private ProductVariantRepository productVariantRepository;
    @Autowired
    private ProductImageRepository productImageRepository;
    @Autowired
    private CategoryRepository categoryRepository;
    @Autowired
    private ColorRepository colorRepository;
    @Autowired
    private SizeRepository sizeRepository;
    @Autowired
    private MaterialRepository materialRepository;
    @Autowired
    private ProductCategoryRepository productCategoryRepository;
    @Autowired    
    private CloudinaryService cloudinaryService;
    @Autowired
    private PromotionProductRepository promotionProductRepository;
    @Autowired
    private PromotionCategoryRepository promotionCategoryRepository;
    @Autowired
    private PromotionAutoApplyService promotionAutoApplyService;
    @Autowired
    private OrderItemRepository orderItemRepository;
    @Autowired
    private ReturnRequestRepository returnRequestRepository;
    
    // Helper method để chuyển đổi trạng thái đơn hàng thành tên hiển thị
    private String getOrderStatusDisplayName(String status) {
        if (status == null) return "Không xác định";
        
        switch (status.toLowerCase()) {
            case "pending": return "Chờ xác nhận";
            case "confirmed": return "Đã xác nhận";
            case "preparing": return "Đang chuẩn bị";
            case "shipping": return "Đang giao hàng";
            case "delivered": return "Đã giao hàng";
            case "cancelled": return "Đã hủy";
            case "returned": return "Đã trả hàng";
            case "delivery_failed": return "Giao hàng thất bại";
            case "return_requested": return "Yêu cầu trả hàng";
            default: return status;
        }
    }
    
    // Helper method để kiểm tra biến thể có trong yêu cầu hoàn trả chưa hoàn thành không
    private void checkReturnRequestForVariant(Long variantId) {
        List<ReturnRequest> activeReturnRequests = returnRequestRepository.findActiveReturnRequestsByVariantId(variantId);
        
        if (!activeReturnRequests.isEmpty()) {
            List<String> returnRequestDetails = activeReturnRequests.stream()
                .map(rr -> String.format("Yêu cầu hoàn trả #%d (Trạng thái: %s, Đơn hàng: #%d)", 
                    rr.getReturnId(), 
                    getReturnStatusDisplayName(rr.getReturnStatus().name()),
                    rr.getOrder().getOrderId()))
                .collect(Collectors.toList());
            
            throw new RuntimeException("Không thể xóa biến thể này vì có " + activeReturnRequests.size() + 
                " yêu cầu hoàn trả chưa hoàn thành:\n" + 
                String.join("\n", returnRequestDetails) + 
                "\n\nChỉ có thể xóa biến thể khi tất cả yêu cầu hoàn trả đã hoàn thành hoặc bị từ chối.");
        }
    }
    
    // Helper method để chuyển đổi trạng thái yêu cầu hoàn trả thành tên hiển thị
    private String getReturnStatusDisplayName(String status) {
        if (status == null) return "Không xác định";
        
        switch (status.toLowerCase()) {
            case "pending": return "Chờ xử lý";
            case "approved": return "Đã chấp nhận";
            case "completed": return "Đã hoàn thành";
            case "rejected": return "Đã từ chối";
            case "canceled": return "Đã hủy";
            default: return status;
        }
    }

    public Page<ProductDTO> findAll(int page) {
        Pageable pageable = PageRequest.of(page, 10);
        Page<Product> products = productRepository.findAll(pageable);
        return products.map(this::toProductDTO);
    }

    public List<ProductDTO> findAll2() {
        List<Product> list = productRepository.findAll();
        return list.stream().map(this::toProductDTO).collect(Collectors.toList());
    }

    
    public List<ProductDTO> searchProducts(String keyword) {
        List<ProductDTO> products = productRepository.search(keyword)
                .stream().map(this::toProductDTO).collect(Collectors.toList());
        return products;
    }

    
    public Page<ProductDTO> getProducts(int page, int size, String keyword, Long categoryId, BigDecimal minPrice,
            BigDecimal maxPrice, Boolean status) {
        Pageable pageable = PageRequest.of(page, size);
        if (keyword != null && !keyword.isEmpty()) {
            return productRepository.search2(keyword, pageable).map(this::toProductDTO);
        }
        return productRepository.filter(categoryId, status, minPrice, maxPrice, pageable).map(this::toProductDTO);
    }

    
    public Page<ProductDTO> getProducts(int page, int size, String keyword, Long categoryId, Long colorId, Long sizeId,
            BigDecimal minPrice, BigDecimal maxPrice, Boolean status, String sort) {
        Pageable pageable;
        if (sort != null) {
            switch (sort) {
                case "name-asc":
                    pageable = PageRequest.of(page, size, Sort.by("name").ascending());
                    break;
                case "name-desc":
                    pageable = PageRequest.of(page, size, Sort.by("name").descending());
                    break;
                case "price-asc":
                    pageable = PageRequest.of(page, size, Sort.by("basePrice").ascending());
                    break;
                case "price-desc":
                    pageable = PageRequest.of(page, size, Sort.by("basePrice").descending());
                    break;
                case "date-asc":
                    pageable = PageRequest.of(page, size, Sort.by("createdAt").ascending());
                    break;
                case "date-desc":
                    pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
                    break;
                case "newest":
                    pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
                    break;
                default:
                    pageable = PageRequest.of(page, size);
                    break;
            }
        } else {
            pageable = PageRequest.of(page, size);
        }
        if (keyword != null && !keyword.isEmpty()) {
            return productRepository
                    .searchWithFilters(keyword, categoryId, colorId, sizeId, status, null, null, pageable)
                    .map(this::toProductDTO);
        }
        
        
        if (categoryId == null && colorId == null && sizeId == null && minPrice == null && maxPrice == null) {
            return productRepository.findAllActive(pageable).map(this::toProductDTO);
        }
        
        return productRepository
                .filterWithColorAndSize(categoryId, colorId, sizeId, status, minPrice, maxPrice, pageable)
                .map(this::toProductDTO);
    }

    
    public ProductDTO getProductById(Long productId) {
        Product product = productRepository.findById(productId).orElseThrow();
        return toProductDTO(product);
    }

    
    @Transactional
    public ProductDTO createProduct(ProductDTO productDTO) {
        // Validate dữ liệu trước khi tạo
        validateProductData(productDTO);
        
        Product product = new Product();
        product.setName(productDTO.getName());
        product.setDescription(productDTO.getDescription());
        product.setShortDescription(productDTO.getShortDescription());
        product.setBasePrice(productDTO.getBasePrice());
        product.setStatus(productDTO.getStatus() != null ? productDTO.getStatus() : true);
        product.setMaterial(materialRepository.findById(productDTO.getMaterialId()).orElseThrow());
        Product saved = productRepository.save(product);

        
        if (productDTO.getCategoryId() != null) {
            Category category = categoryRepository.findById(productDTO.getCategoryId()).orElseThrow();
            ProductCategory productCategory = ProductCategory.builder()
                    .product(saved)
                    .category(category)
                    .build();
            productCategoryRepository.save(productCategory);
        }

        // Tự động áp dụng promotion cho sản phẩm mới
        try {
            promotionAutoApplyService.autoApplyPromotionForNewProduct(saved);
        } catch (Exception e) {
            // Log lỗi nhưng không làm gián đoạn việc tạo sản phẩm
            System.err.println("Lỗi khi tự động áp dụng promotion cho sản phẩm mới: " + e.getMessage());
        }

        return toProductDTO(saved);
    }

    
    @Transactional
    public ProductDTO updateProduct(Long productId, ProductDTO productDTO) {
        // Validate dữ liệu trước khi cập nhật
        validateProductData(productDTO);
        
        Product product = productRepository.findById(productId).orElseThrow();
        product.setName(productDTO.getName());
        product.setDescription(productDTO.getDescription());
        product.setShortDescription(productDTO.getShortDescription());
        product.setBasePrice(productDTO.getBasePrice());
        product.setStatus(productDTO.getStatus());
        product.setMaterial(materialRepository.findById(productDTO.getMaterialId()).orElseThrow());
        Product saved = productRepository.save(product);
        return toProductDTO(saved);
    }

    
    @Transactional
    public void softDeleteProduct(Long productId) {
        Product product = productRepository.findById(productId).orElseThrow();
        productRepository.save(product);
    }

    
    public List<ProductVariantDTO> getVariantsByProductId(Long productId) {
        return productVariantRepository.findByProduct_ProductIdAndDeletedAtIsNull(productId)
                .stream().map(this::toProductVariantDTO).collect(Collectors.toList());
    }

    
    @Transactional
    public ProductVariantDTO addVariantToProduct(Long productId, ProductVariantDTO variantDTO) {
        // Validate dữ liệu biến thể trước khi thêm
        validateVariantData(variantDTO);
        
        if (variantDTO.getColorId() != null && variantDTO.getSizeId() != null) {
            boolean exists = productVariantRepository
                    .existsByProduct_ProductIdAndColor_ColorIdAndSize_SizeIdAndDeletedAtIsNull(
                            productId, variantDTO.getColorId(), variantDTO.getSizeId());
            if (exists) {
                throw new RuntimeException("Đã tồn tại biến thể với màu sắc và kích cỡ này!");
            }
        }
        Product product = productRepository.findById(productId).orElseThrow();
        ProductVariant variant = new ProductVariant();
        variant.setProduct(product);
        variant.setName(variantDTO.getName());
        variant.setSku(variantDTO.getSku());
        if (variantDTO.getBarcode() == null || variantDTO.getBarcode().isEmpty()) {
            String barcode;
            do {
                barcode = generateBarcode();
            } while (productVariantRepository.existsByBarcodeAndDeletedAtIsNull(barcode));
            variant.setBarcode(barcode);
        } else {
            if (productVariantRepository.existsByBarcodeAndDeletedAtIsNull(variantDTO.getBarcode())) {
                throw new RuntimeException("Barcode đã tồn tại!");
            }
            variant.setBarcode(variantDTO.getBarcode());
        }
        variant.setPrice(variantDTO.getPrice());
        variant.setDiscountPrice(variantDTO.getDiscountPrice());
        variant.setDiscountPriceStartAt(variantDTO.getDiscountPriceStartAt());
        variant.setDiscountPriceEndAt(variantDTO.getDiscountPriceEndAt());
        variant.setQuantityInStock(variantDTO.getQuantityInStock());
        variant.setIsActive(variantDTO.getIsActive());
        if (variantDTO.getColorId() != null) {
            variant.setColor(colorRepository.findById(variantDTO.getColorId()).orElse(null));
        }
        if (variantDTO.getSizeId() != null) {
            variant.setSize(sizeRepository.findById(variantDTO.getSizeId()).orElse(null));
        }
        ProductVariant saved = productVariantRepository.save(variant);
        
        // Tự động áp dụng promotion cho biến thể mới
        try {
            promotionAutoApplyService.autoApplyPromotionForNewVariant(saved);
        } catch (Exception e) {
            // Log lỗi nhưng không làm gián đoạn việc tạo biến thể
            System.err.println("Lỗi khi tự động áp dụng promotion cho biến thể mới: " + e.getMessage());
        }
        
        return toProductVariantDTO(saved);
    }

    
    @Transactional
    public ProductVariantDTO updateVariant(Long variantId, ProductVariantDTO variantDTO) {
        try {
            
            // Validate dữ liệu đầu vào
            if (variantDTO == null) {
                throw new RuntimeException("Variant DTO không được null");
            }
            
            if (variantId == null || variantId <= 0) {
                throw new RuntimeException("Variant ID không hợp lệ: " + variantId);
            }
            
            // Validate dữ liệu biến thể trước khi cập nhật
            validateVariantData(variantDTO);
            
            // Validate các trường bắt buộc
            if (variantDTO.getName() == null || variantDTO.getName().trim().isEmpty()) {
                throw new RuntimeException("Tên biến thể không được để trống");
            }
            
            if (variantDTO.getSku() == null || variantDTO.getSku().trim().isEmpty()) {
                throw new RuntimeException("SKU không được để trống");
            }
            
            if (variantDTO.getPrice() == null || variantDTO.getPrice().compareTo(BigDecimal.ZERO) <= 0) {
                throw new RuntimeException("Giá phải lớn hơn 0");
            }
            
            if (variantDTO.getQuantityInStock() == null || variantDTO.getQuantityInStock() < 0) {
                throw new RuntimeException("Số lượng tồn kho không được âm");
            }
            
            ProductVariant variant = productVariantRepository.findById(variantId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy biến thể với ID: " + variantId));

            variant.setName(variantDTO.getName());
            variant.setSku(variantDTO.getSku());
            variant.setBarcode(variantDTO.getBarcode());
            variant.setPrice(variantDTO.getPrice());
            variant.setQuantityInStock(variantDTO.getQuantityInStock());
            variant.setIsActive(variantDTO.getIsActive());
            
            // Xử lý discount price và thời gian
            if (variantDTO.getDiscountPrice() != null && variantDTO.getDiscountPrice().compareTo(BigDecimal.ZERO) > 0) {
                // Validate discount price
                if (variantDTO.getDiscountPrice().compareTo(variantDTO.getPrice()) >= 0) {
                    throw new RuntimeException("Giá khuyến mãi phải nhỏ hơn giá gốc");
                }
                
                // Validate thời gian khuyến mãi
                if (variantDTO.getDiscountPriceStartAt() == null || variantDTO.getDiscountPriceEndAt() == null) {
                    throw new RuntimeException("Phải có thời gian bắt đầu và kết thúc khuyến mãi");
                }
                
                if (variantDTO.getDiscountPriceStartAt().isAfter(variantDTO.getDiscountPriceEndAt())) {
                    throw new RuntimeException("Thời gian bắt đầu khuyến mãi phải trước thời gian kết thúc");
                }
                
                variant.setDiscountPrice(variantDTO.getDiscountPrice());
                variant.setDiscountPriceStartAt(variantDTO.getDiscountPriceStartAt());
                variant.setDiscountPriceEndAt(variantDTO.getDiscountPriceEndAt());
                
                System.out.println("Updated discount price: " + variantDTO.getDiscountPrice());
                System.out.println("Discount period: " + variantDTO.getDiscountPriceStartAt() + " to " + variantDTO.getDiscountPriceEndAt());
            } else {
                variant.setDiscountPrice(null);
                variant.setDiscountPriceStartAt(null);
                variant.setDiscountPriceEndAt(null);
                System.out.println("Cleared discount price and period");
            }
            return toProductVariantDTO(variant);
                
        } catch (Exception e) {
            e.printStackTrace();
            throw e;
        }
    }

    
    @Transactional
    public void deleteVariant(Long variantId) {
        // Kiểm tra xem biến thể có đơn hàng chưa giao thành công không
        List<OrderItem> orderItems = orderItemRepository.findByVariant_VariantId(variantId);
        
        // Kiểm tra xem có đơn hàng nào chưa giao thành công không
        boolean hasUncompletedOrders = orderItems.stream()
            .anyMatch(item -> {
                String orderStatus = item.getOrder().getStatus();
                // Chỉ cho phép xóa khi tất cả đơn hàng đã giao thành công
                return !"delivered".equalsIgnoreCase(orderStatus) && 
                       !"cancelled".equalsIgnoreCase(orderStatus) && 
                       !"returned".equalsIgnoreCase(orderStatus);
            });
        
        if (hasUncompletedOrders) {
            // Tìm thông tin chi tiết về các đơn hàng chưa hoàn thành
            List<String> uncompletedOrderDetails = orderItems.stream()
                .filter(item -> {
                    String orderStatus = item.getOrder().getStatus();
                    return !"delivered".equalsIgnoreCase(orderStatus) && 
                           !"cancelled".equalsIgnoreCase(orderStatus) && 
                           !"returned".equalsIgnoreCase(orderStatus);
                })
                .map(item -> String.format("Đơn hàng #%d (Trạng thái: %s)", 
                    item.getOrder().getOrderId(), 
                    getOrderStatusDisplayName(item.getOrder().getStatus())))
                .collect(Collectors.toList());
            
            throw new RuntimeException("Không thể xóa biến thể này vì có " + uncompletedOrderDetails.size() + 
                " đơn hàng chưa giao thành công:\n" + 
                String.join("\n", uncompletedOrderDetails) + 
                "\n\nChỉ có thể xóa biến thể khi tất cả đơn hàng đã giao thành công.");
        }
        
        // Kiểm tra xem biến thể có trong yêu cầu hoàn trả chưa hoàn thành không
        checkReturnRequestForVariant(variantId);
        
        // Nếu tất cả điều kiện đều thỏa mãn, tiến hành xóa
        promotionProductRepository.deleteByVariantId(variantId);
        
        List<ProductImage> images = productImageRepository.findByVariant_VariantId(variantId);
        for (ProductImage image : images) {
            try {
                cloudinaryService.deleteFile(image.getImageUrl());
            } catch (Exception e) {
                System.err.println("Lỗi khi xóa ảnh từ Cloudinary: " + e.getMessage());
            }
        }
        productImageRepository.deleteAll(images);
        
        ProductVariant variant = productVariantRepository.findById(variantId).orElseThrow();
        variant.setDeletedAt(LocalDateTime.now());
        // Không thêm chữ "delete" vào SKU nữa
        productVariantRepository.save(variant);
    }

    
    public List<ProductImageDTO> getImagesByProductId(Long productId) {
        return productImageRepository.findByProduct_ProductId(productId)
                .stream().map(this::toProductImageDTO).collect(Collectors.toList());
    }

    
    public List<ProductImageDTO> getProductThumbnails(Long productId) {
        return productImageRepository.findByProduct_ProductIdAndImageType(productId, "thumbnail")
                .stream().map(this::toProductImageDTO).collect(Collectors.toList());
    }

    
    public List<ProductImageDTO> getAllProductImage(Long productId) {
        return productImageRepository.findByProduct_ProductId(productId)
                .stream().map(this::toProductImageDTO).collect(Collectors.toList());
    }

    @Transactional
    public ProductImageDTO addImageToProduct(Long productId, ProductImageDTO imageDTO) {
        Product product = productRepository.findById(productId).orElseThrow();
        ProductImage image = new ProductImage();
        image.setProduct(product);
        image.setImageUrl(imageDTO.getImageUrl());
        image.setImageType(imageDTO.getImageType());
        ProductImage saved = productImageRepository.save(image);
        return toProductImageDTO(saved);
    }

    @Transactional
    public void deleteImage(Long imageId) {
        ProductImage image = productImageRepository.findById(imageId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy ảnh với ID: " + imageId));

        try {
            
            boolean cloudinaryDeleted = cloudinaryService.deleteFile(image.getImageUrl());

            
            productImageRepository.deleteById(imageId);

            
            if (!cloudinaryDeleted) {
                System.err.println("Cảnh báo: Không thể xóa file từ Cloudinary: " + image.getImageUrl());
            }

        } catch (Exception e) {
            throw new RuntimeException("Lỗi khi xóa ảnh: " + e.getMessage());
        }
    }

    
    public List<ProductDTO> getLatestProducts(int limit) {
        Pageable pageable = PageRequest.of(0, limit);
        return productRepository.findLatestProducts(pageable)
                .stream().map(this::toProductDTO).collect(Collectors.toList());
    }

    public List<ProductDTO> getDiscountedProducts(int limit) {
        Pageable pageable = PageRequest.of(0, limit);
        return productRepository.findDiscountedProducts(pageable)
                .stream().map(this::toProductDTO).collect(Collectors.toList());
    }

    public List<ProductDTO> getBestSellingProducts(int limit) {
        // Lấy sản phẩm bán chạy nhất trong 30 ngày gần đây
        LocalDateTime endDate = LocalDateTime.now();
        LocalDateTime startDate = endDate.minusDays(30);
        
        List<Map<String, Object>> topProducts = orderItemRepository.findTopProducts(startDate, endDate, limit);
        
        List<ProductDTO> bestSellingProducts = new ArrayList<>();
        for (Map<String, Object> productData : topProducts) {
            Long productId = (Long) productData.get("productId");
            Product product = productRepository.findById(productId).orElse(null);
            if (product != null && product.getStatus()) {
                bestSellingProducts.add(toProductDTO(product));
            }
        }
        
        // Nếu không đủ sản phẩm bán chạy, lấy thêm sản phẩm mới nhất
        if (bestSellingProducts.size() < limit) {
            int remainingCount = limit - bestSellingProducts.size();
            List<ProductDTO> latestProducts = getLatestProducts(remainingCount);
            
            // Loại bỏ sản phẩm đã có trong danh sách bán chạy
            Set<Long> existingProductIds = bestSellingProducts.stream()
                    .map(ProductDTO::getProductId)
                    .collect(Collectors.toSet());
            
            latestProducts.stream()
                    .filter(p -> !existingProductIds.contains(p.getProductId()))
                    .limit(remainingCount)
                    .forEach(bestSellingProducts::add);
        }
        
        return bestSellingProducts;
    }

    public Page<ProductDTO> filterProducts(
            Long categoryId, Boolean status, String keyword, String sort, int page, int size) {
        Pageable pageable;
        switch (sort != null ? sort : "") {
            case "name-asc":
                pageable = PageRequest.of(page, size, Sort.by("name").ascending());
                break;
            case "name-desc":
                pageable = PageRequest.of(page, size, Sort.by("name").descending());
                break;
            case "price-asc":
                pageable = PageRequest.of(page, size, Sort.by("basePrice").ascending());
                break;
            case "price-desc":
                pageable = PageRequest.of(page, size, Sort.by("basePrice").descending());
                break;
            case "date-asc":
                pageable = PageRequest.of(page, size, Sort.by("createdAt").ascending());
                break;
            case "date-desc":
                pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
                break;
            default:
                pageable = PageRequest.of(page, size);
                break;
        }
        if (keyword != null && !keyword.isEmpty()) {
            List<Product> products = productRepository.search(keyword);
            List<ProductDTO> dtos = products.stream().map(this::toProductDTO).collect(Collectors.toList());
            int start = Math.min(page * size, dtos.size());
            int end = Math.min((page + 1) * size, dtos.size());
            return new PageImpl<>(dtos.subList(start, end), pageable, dtos.size());
        }
        return productRepository.filter(categoryId, status, null, null, pageable).map(this::toProductDTO);
    }

    public List<CategoryDTO> getAllCategoryDTOs() {
        List<Category> allCategories = categoryRepository.findAll();

        
        Map<Long, CategoryDTO> categoryMap = new HashMap<>();

        
        for (Category category : allCategories) {
            CategoryDTO dto = CategoryDTO.builder()
                    .categoryId(category.getCategoryId())
                    .name(category.getName())
                    .parentId(category.getParent() != null ? category.getParent().getCategoryId() : null)
                    .children(new ArrayList<>())
                    .build();
            categoryMap.put(category.getCategoryId(), dto);
        }

        
        List<CategoryDTO> rootCategories = new ArrayList<>();
        for (CategoryDTO dto : categoryMap.values()) {
            if (dto.getParentId() == null) {
                
                rootCategories.add(dto);
            } else {
                
                CategoryDTO parent = categoryMap.get(dto.getParentId());
                if (parent != null) {
                    parent.getChildren().add(dto);
                }
            }
        }

        return rootCategories;
    }

    
    private List<Long> getAllCategoryIds(List<CategoryDTO> categories) {
        List<Long> allIds = new ArrayList<>();
        for (CategoryDTO category : categories) {
            allIds.add(category.getCategoryId());
            if (category.getChildren() != null && !category.getChildren().isEmpty()) {
                allIds.addAll(getAllCategoryIds(category.getChildren()));
            }
        }
        return allIds;
    }

    
    public List<Long> getAllFlatCategoryIds() {
        List<CategoryDTO> hierarchicalCategories = getAllCategoryDTOs();
        return getAllCategoryIds(hierarchicalCategories);
    }

    
    @Transactional
    public void updateProductCategories(Long productId, List<Long> categoryIds) {
        Product product = productRepository.findById(productId).orElseThrow();

        
        productCategoryRepository.deleteByProduct_ProductId(productId);

        
        if (categoryIds != null && !categoryIds.isEmpty()) {
            for (Long categoryId : categoryIds) {
                Category category = categoryRepository.findById(categoryId).orElse(null);
                if (category != null) {
                    ProductCategory productCategory = ProductCategory.builder()
                            .product(product)
                            .category(category)
                            .build();
                    productCategoryRepository.save(productCategory);
                }
            }
        }
        
        // Tự động áp dụng promotion cho sản phẩm sau khi cập nhật danh mục
        try {
            promotionAutoApplyService.autoApplyPromotionForUpdatedProductCategories(product, categoryIds);
        } catch (Exception e) {
            // Log lỗi nhưng không làm gián đoạn việc cập nhật danh mục
            System.err.println("Lỗi khi tự động áp dụng promotion sau khi cập nhật danh mục: " + e.getMessage());
        }
    }

    
    public List<Long> getProductCategoryIds(Long productId) {
        Product product = productRepository.findById(productId).orElseThrow();
        if (product.getProductCategories() != null) {
            return product.getProductCategories().stream()
                    .map(pc -> pc.getCategory().getCategoryId())
                    .collect(Collectors.toList());
        }
        return new ArrayList<>();
    }

    
    private ProductDTO toProductDTO(Product product) {
        
        List<CategoryDTO> productCategories = new ArrayList<>();
        if (product.getProductCategories() != null) {
            productCategories = product.getProductCategories().stream()
                    .map(pc -> CategoryDTO.builder()
                            .categoryId(pc.getCategory().getCategoryId())
                            .name(pc.getCategory().getName())
                            .parentId(
                                    pc.getCategory().getParent() != null ? pc.getCategory().getParent().getCategoryId()
                                            : null)
                            .build())
                    .collect(Collectors.toList());
        }

        
        
        BigDecimal finalPrice = null;
        String sku = null;
        if (product.getVariants() != null && !product.getVariants().isEmpty()) {
            finalPrice = product.getVariants().stream()
                    .map(this::getVariantEffectivePrice)
                    .min(Comparator.naturalOrder())
                    .orElse(product.getBasePrice());
            
            sku = product.getVariants().get(0).getSku();
        } else {
            finalPrice = product.getBasePrice();
        }

        return ProductDTO.builder()
                .productId(product.getProductId())
                .name(product.getName())
                .description(product.getDescription())
                .shortDescription(product.getShortDescription())
                .basePrice(product.getBasePrice())
                .finalPrice(finalPrice)
                .status(product.getStatus())
                .sku(sku) 
                .materialId(product.getMaterial() != null ? product.getMaterial().getMaterialId() : null)
                .materialName(product.getMaterial() != null ? product.getMaterial().getName() : null)
                .categories(productCategories)
                .images(getAllProductImage(product.getProductId()))
                .variants(product.getVariants() != null
                        ? product.getVariants().stream().map(this::toProductVariantDTO).collect(Collectors.toList())
                        : new ArrayList<>())
                .createdAt(product.getCreatedAt())
                .updatedAt(product.getUpdatedAt())
                .averageRating(
                        product.getReviews() != null && !product.getReviews().isEmpty()
                                ? product.getReviews().stream()
                                        .mapToDouble(r -> r.getRating() != null ? r.getRating() : 0).average().orElse(0)
                                : null)
                .build();
    }

    
    
    private BigDecimal getVariantEffectivePrice(ProductVariant variant) {
        
        // Ưu tiên 1: Kiểm tra chương trình giảm giá (promotion) trước
        BigDecimal promoPrice = getDynamicDiscountPrice(variant);
        if (promoPrice != null && promoPrice.compareTo(BigDecimal.ZERO) > 0 && promoPrice.compareTo(variant.getPrice()) < 0) {
            return promoPrice;
        }
        
        // Ưu tiên 2: Nếu không có promotion, mới kiểm tra discountPrice trong variant
        LocalDateTime now = LocalDateTime.now();
        if (variant.getDiscountPrice() != null
                && variant.getDiscountPriceStartAt() != null
                && variant.getDiscountPriceEndAt() != null
                && !now.isBefore(variant.getDiscountPriceStartAt())
                && !now.isAfter(variant.getDiscountPriceEndAt())
                && variant.getDiscountPrice().compareTo(BigDecimal.ZERO) > 0
                && variant.getDiscountPrice().compareTo(variant.getPrice()) < 0) {
            return variant.getDiscountPrice();
        }
        
        return variant.getPrice();
    }
    
    /**
     * Kiểm tra xem variant có đang trong chương trình giảm giá không
     */
    private boolean hasActivePromotion(ProductVariant variant) {
        BigDecimal promoPrice = getDynamicDiscountPrice(variant);
        return promoPrice != null && promoPrice.compareTo(BigDecimal.ZERO) > 0 && promoPrice.compareTo(variant.getPrice()) < 0;
    }

    private ProductVariantDTO toProductVariantDTO(ProductVariant variant) {
        // Lấy giá hiệu quả (có thể từ promotion hoặc variant discount)
        BigDecimal effectivePrice = getVariantEffectivePrice(variant);
        BigDecimal originalPrice = variant.getPrice();
        
        // Xác định thời gian discount
        LocalDateTime discountStartAt = variant.getDiscountPriceStartAt();
        LocalDateTime discountEndAt = variant.getDiscountPriceEndAt();
        
        // Nếu có promotion, cập nhật thời gian từ promotion
        if (hasActivePromotion(variant)) {
            List<PromotionProduct> activePromotions = promotionProductRepository
                    .findByVariant_VariantId(variant.getVariantId())
                    .stream()
                    .filter(pp -> {
                        Promotion promo = pp.getPromotion();
                        LocalDateTime now = LocalDateTime.now();
                        return promo.getIsActive() != null && promo.getIsActive()
                                && !now.isBefore(promo.getStartDate())
                                && !now.isAfter(promo.getEndDate());
                    })
                    .collect(Collectors.toList());
            
            if (!activePromotions.isEmpty()) {
                Promotion bestPromo = activePromotions.stream()
                        .map(PromotionProduct::getPromotion)
                        .max(Comparator.comparing(promo -> promo.getDiscountValue() != null ? promo.getDiscountValue() : BigDecimal.ZERO))
                        .orElse(null);
                
                if (bestPromo != null) {
                    discountStartAt = bestPromo.getStartDate();
                    discountEndAt = bestPromo.getEndDate();
                }
            }
        }
        // Nếu không có promotion, sử dụng thời gian từ variant discount
        else if (variant.getDiscountPrice() != null && variant.getDiscountPrice().compareTo(BigDecimal.ZERO) > 0) {
            discountStartAt = variant.getDiscountPriceStartAt();
            discountEndAt = variant.getDiscountPriceEndAt();
        }
        
        ProductVariantDTO dto = ProductVariantDTO.builder()
                .variantId(variant.getVariantId())
                .productId(variant.getProduct() != null ? variant.getProduct().getProductId() : null)
                .name(variant.getName())
                .sku(variant.getSku())
                .barcode(variant.getBarcode())
                .colorId(variant.getColor() != null ? variant.getColor().getColorId() : null)
                .colorName(variant.getColor() != null ? variant.getColor().getName() : null)
                .sizeId(variant.getSize() != null ? variant.getSize().getSizeId() : null)
                .sizeName(variant.getSize() != null ? variant.getSize().getName() : null)
                .price(originalPrice)
                .discountPrice(effectivePrice.compareTo(originalPrice) < 0 ? effectivePrice : null)
                .discountPriceStartAt(discountStartAt)
                .discountPriceEndAt(discountEndAt)
                .quantityInStock(variant.getQuantityInStock())
                .isActive(variant.getIsActive())
                .images(getImagesByVariantId(variant.getVariantId()))
                .createdAt(variant.getCreatedAt())
                .updatedAt(variant.getUpdatedAt())
                .build();
        return dto;
    }

    private BigDecimal getDynamicDiscountPrice(ProductVariant variant) {
        // Ưu tiên 1: Kiểm tra promotion trực tiếp cho variant
        List<PromotionProduct> activePromotions = promotionProductRepository
                .findByVariant_VariantId(variant.getVariantId())
                .stream()
                .filter(pp -> {
                    Promotion promo = pp.getPromotion();
                    LocalDateTime now = LocalDateTime.now();
                    return promo.getIsActive() != null && promo.getIsActive()
                            && !now.isBefore(promo.getStartDate())
                            && !now.isAfter(promo.getEndDate());
                })
                .collect(Collectors.toList());
        
        // Ưu tiên 2: Kiểm tra promotion theo danh mục của sản phẩm
        List<PromotionCategory> categoryPromotions = new ArrayList<>();
        if (variant.getProduct() != null && variant.getProduct().getProductCategories() != null) {
            List<Long> categoryIds = variant.getProduct().getProductCategories().stream()
                    .filter(pc -> pc != null && pc.getCategory() != null)
                    .map(pc -> pc.getCategory().getCategoryId())
                    .collect(Collectors.toList());
            
            if (!categoryIds.isEmpty()) {
                // Sử dụng method mới để tìm tất cả promotion categories theo danh sách category IDs
                categoryPromotions = promotionCategoryRepository.findByCategory_CategoryIdIn(categoryIds)
                        .stream()
                        .filter(pc -> {
                            Promotion promo = pc.getPromotion();
                            LocalDateTime now = LocalDateTime.now();
                            return promo.getIsActive() != null && promo.getIsActive()
                                    && !now.isBefore(promo.getStartDate())
                                    && !now.isAfter(promo.getEndDate());
                        })
                        .collect(Collectors.toList());
            }
        }
        
        // Gộp tất cả promotion và tìm promotion tốt nhất
        List<Promotion> allPromotions = new ArrayList<>();
        
        // Thêm promotion trực tiếp cho variant
        allPromotions.addAll(activePromotions.stream()
                .map(PromotionProduct::getPromotion)
                .collect(Collectors.toList()));
        
        // Thêm promotion theo danh mục
        allPromotions.addAll(categoryPromotions.stream()
                .map(PromotionCategory::getPromotion)
                .collect(Collectors.toList()));
        
        if (allPromotions.isEmpty()) {
            return null;
        }
        
        // Tìm promotion có giá trị giảm giá cao nhất
        Promotion bestPromo = allPromotions.stream()
                .max(Comparator.comparing(promo -> {
                    if (promo.getType() == Promotion.PromotionType.PERCENTAGE) {
                        // Tính giá trị giảm giá thực tế cho promotion phần trăm
                        BigDecimal discountAmount = variant.getPrice().multiply(promo.getDiscountValue())
                                .divide(BigDecimal.valueOf(100), 2, BigDecimal.ROUND_HALF_UP);
                        return discountAmount;
                    } else {
                        // Promotion cố định, trả về giá trị giảm giá
                        return promo.getDiscountValue();
                    }
                }))
                .orElse(null);
        
        if (bestPromo == null) {
            return null;
        }
        
        // Tính giá sau giảm
        if (bestPromo.getType() == Promotion.PromotionType.PERCENTAGE) {
            BigDecimal percent = bestPromo.getDiscountValue();
            BigDecimal discount = variant.getPrice().multiply(percent).divide(BigDecimal.valueOf(100), 2, BigDecimal.ROUND_HALF_UP);
            BigDecimal discountedPrice = variant.getPrice().subtract(discount);
            return discountedPrice.max(BigDecimal.ZERO).setScale(2, BigDecimal.ROUND_HALF_UP);
        } else {
            return variant.getPrice().subtract(bestPromo.getDiscountValue()).max(BigDecimal.ZERO).setScale(2, BigDecimal.ROUND_HALF_UP);
        }
    }

    private ProductImageDTO toProductImageDTO(ProductImage image) {
        return ProductImageDTO.builder()
                .imageId(image.getImageId())
                .productId(image.getProduct() != null ? image.getProduct().getProductId() : null)
                .variantId(image.getVariant() != null ? image.getVariant().getVariantId() : null)
                .imageUrl(image.getImageUrl())
                .imageType(image.getImageType())
                .createdAt(image.getCreatedAt())
                .build();
    }

    
    public ProductVariantDTO getVariantById(Long variantId) {
        ProductVariant variant = productVariantRepository.findById(variantId).orElseThrow();
        return toProductVariantDTO(variant);
    }

    
    public List<ProductImageDTO> getImagesByVariantId(Long variantId) {
        return productImageRepository.findByVariant_VariantId(variantId)
                .stream().map(this::toProductImageDTO).collect(Collectors.toList());
    }

    
    @Transactional
    public List<ProductImageDTO> uploadVariantImages(Long variantId, MultipartFile[] images) {
        ProductVariant variant = productVariantRepository.findById(variantId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy biến thể với ID: " + variantId));

        List<ProductImageDTO> uploadedImages = new ArrayList<>();
        List<String> errorMessages = new ArrayList<>();

        for (int i = 0; i < images.length; i++) {
            MultipartFile file = images[i];
            if (file != null && !file.isEmpty()) {
                try {
                    
                    String imageUrl = cloudinaryService.uploadFile(file, "variants");

                    
                    ProductImage image = new ProductImage();
                    image.setProduct(variant.getProduct());
                    image.setVariant(variant);
                    image.setImageUrl(imageUrl);
                    image.setImageType("variant");

                    ProductImage savedImage = productImageRepository.save(image);
                    uploadedImages.add(toProductImageDTO(savedImage));

                } catch (IOException e) {
                    errorMessages.add("File " + (i + 1) + " (" + file.getOriginalFilename() + "): " + e.getMessage());
                } catch (Exception e) {
                    errorMessages.add("File " + (i + 1) + " (" + file.getOriginalFilename() + "): Lỗi không xác định");
                }
            }
        }

        
        if (!errorMessages.isEmpty()) {
            throw new RuntimeException("Lỗi khi upload một số file: " + String.join("; ", errorMessages));
        }

        return uploadedImages;
    }

    
    @Transactional
    public List<ProductImageDTO> uploadProductImages(Long productId, MultipartFile[] images) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy sản phẩm với ID: " + productId));

        List<ProductImageDTO> uploadedImages = new ArrayList<>();
        List<String> errorMessages = new ArrayList<>();

        for (int i = 0; i < images.length; i++) {
            MultipartFile file = images[i];
            if (file != null && !file.isEmpty()) {
                try {
                    
                    String imageUrl = cloudinaryService.uploadFile(file, "products");

                    
                    ProductImage image = new ProductImage();
                    image.setProduct(product);
                    image.setVariant(null); 
                    image.setImageUrl(imageUrl);
                    image.setImageType("thumbnail"); 

                    ProductImage savedImage = productImageRepository.save(image);
                    uploadedImages.add(toProductImageDTO(savedImage));

                } catch (IOException e) {
                    errorMessages.add("File " + (i + 1) + " (" + file.getOriginalFilename() + "): " + e.getMessage());
                } catch (Exception e) {
                    errorMessages.add("File " + (i + 1) + " (" + file.getOriginalFilename() + "): Lỗi không xác định");
                }
            }
        }

        
        if (!errorMessages.isEmpty()) {
            throw new RuntimeException("Lỗi khi upload một số file: " + String.join("; ", errorMessages));
        }

        return uploadedImages;
    }

    
    @Transactional
    public void deleteProductImage(Long imageId) {
        ProductImage image = productImageRepository.findById(imageId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy ảnh với ID: " + imageId));

        try {
            
            boolean cloudinaryDeleted = cloudinaryService.deleteFile(image.getImageUrl());

            
            productImageRepository.deleteById(imageId);

            
            if (!cloudinaryDeleted) {
                System.err.println("Cảnh báo: Không thể xóa file từ Cloudinary: " + image.getImageUrl());
            }

        } catch (Exception e) {
            throw new RuntimeException("Lỗi khi xóa ảnh sản phẩm: " + e.getMessage());
        }
    }

    
    @Transactional
    public List<ProductVariantDTO> generateVariants(Long productId) {
        Product product = productRepository.findById(productId).orElseThrow();
        List<com.datn.teeshirt.Entity.Color> colors = colorRepository.findAll();
        List<com.datn.teeshirt.Entity.Size> sizes = sizeRepository.findAll();
        List<ProductVariant> existingVariants = productVariantRepository
                .findByProduct_ProductIdAndDeletedAtIsNull(productId);
        List<String> existingCombinations = existingVariants.stream()
                .map(v -> v.getColor().getColorId() + "-" + v.getSize().getSizeId())
                .toList();
        List<ProductVariantDTO> generatedVariants = new ArrayList<>();
        for (com.datn.teeshirt.Entity.Color color : colors) {
            for (com.datn.teeshirt.Entity.Size size : sizes) {
                String key = color.getColorId() + "-" + size.getSizeId();
                if (!existingCombinations.contains(key)) {
                    ProductVariant variant = new ProductVariant();
                    variant.setProduct(product);
                    variant.setName(product.getName() + " - " + color.getName() + " - " + size.getName());
                    variant.setSku(generateSKU(product, color, size));
                                            variant.setBarcode(generateBarcodeWithInfo(product.getProductId(), color.getColorId(), size.getSizeId()));
                    variant.setPrice(product.getBasePrice());
                    variant.setQuantityInStock(0);
                    variant.setIsActive(true);
                    variant.setColor(color);
                    variant.setSize(size);
                    ProductVariant saved = productVariantRepository.save(variant);
                    generatedVariants.add(toProductVariantDTO(saved));
                }
            }
        }
        return generatedVariants;
    }

    
    @Transactional
    public List<ProductVariantDTO> generateVariantsFromCombinations(Long productId, List<Map<String, Object>> combinations) {
        Product product = productRepository.findById(productId).orElseThrow();
        List<ProductVariantDTO> generatedVariants = new ArrayList<>();
        
        for (Map<String, Object> combination : combinations) {
            try {
                Long colorId = Long.valueOf(combination.get("colorId").toString());
                Long sizeId = Long.valueOf(combination.get("sizeId").toString());
                
                
                com.datn.teeshirt.Entity.Color color = colorRepository.findById(colorId).orElse(null);
                com.datn.teeshirt.Entity.Size size = sizeRepository.findById(sizeId).orElse(null);
                
                if (color != null && size != null) {
                    
                    boolean exists = productVariantRepository.existsByProduct_ProductIdAndColor_ColorIdAndSize_SizeIdAndDeletedAtIsNull(
                        productId, colorId, sizeId);
                    
                    if (!exists) {
                        
                        ProductVariant variant = new ProductVariant();
                        variant.setProduct(product);
                        variant.setName(product.getName() + " - " + color.getName() + " - " + size.getName());
                        
                        
                        if (combination.get("sku") != null && !combination.get("sku").toString().isEmpty()) {
                            
                            String frontendSku = combination.get("sku").toString();
                            if (productVariantRepository.existsBySkuAndDeletedAtIsNull(frontendSku)) {
                                
                                variant.setSku(generateUniqueSKU(product, color, size));
                                System.out.println("SKU trùng lặp: " + frontendSku + " -> Tạo mới: " + variant.getSku());
                            } else {
                                variant.setSku(frontendSku);
                            }
                        } else {
                            
                        variant.setSku(generateSKU(product, color, size));
                        }
                        
                        
                        if (combination.get("barcode") != null && !combination.get("barcode").toString().isEmpty()) {
                            
                            String frontendBarcode = combination.get("barcode").toString();
                            if (productVariantRepository.existsByBarcodeAndDeletedAtIsNull(frontendBarcode)) {
                                
                                variant.setBarcode(generateExtendedBarcode(product.getProductId(), color.getColorId(), size.getSizeId()));
                                System.out.println("Barcode trùng lặp: " + frontendBarcode + " -> Tạo mới: " + variant.getBarcode());
                            } else {
                                variant.setBarcode(frontendBarcode);
                            }
                        } else {
                            
                            variant.setBarcode(generateBarcodeWithInfo(product.getProductId(), color.getColorId(), size.getSizeId()));
                        }
                        
                        
                        if (combination.get("price") != null) {
                            try {
                                BigDecimal price = new BigDecimal(combination.get("price").toString());
                                variant.setPrice(price);
                            } catch (Exception e) {
                        variant.setPrice(product.getBasePrice());
                            }
                        } else {
                            variant.setPrice(product.getBasePrice());
                        }
                        
                        
                        if (combination.get("stock") != null) {
                            try {
                                Integer stock = Integer.valueOf(combination.get("stock").toString());
                                variant.setQuantityInStock(stock);
                            } catch (Exception e) {
                        variant.setQuantityInStock(0);
                            }
                        } else {
                            variant.setQuantityInStock(0);
                        }
                        
                        variant.setIsActive(true);
                        variant.setColor(color);
                        variant.setSize(size);
                        
                        ProductVariant saved = productVariantRepository.save(variant);
                        ProductVariantDTO savedDTO = toProductVariantDTO(saved);
                        savedDTO.setExists(false); 
                        generatedVariants.add(savedDTO);
                        
                    } else {
                        
                        Optional<ProductVariant> existingVariantOpt = productVariantRepository.findByProductAndColorAndSizeAndDeletedAtIsNull(
                            product, color, size);
                        
                        if (existingVariantOpt.isPresent()) {
                            ProductVariant existingVariant = existingVariantOpt.get();
                            ProductVariantDTO existingDTO = toProductVariantDTO(existingVariant);
                            existingDTO.setExists(true); 
                            generatedVariants.add(existingDTO);
                        }
                    }
                }
            } catch (Exception e) {
                System.err.println("Lỗi khi tạo biến thể: " + e.getMessage());
            }
        }
        
        return generatedVariants;
    }

    private String generateSKU(Product product, com.datn.teeshirt.Entity.Color color,
            com.datn.teeshirt.Entity.Size size) {
        
        
        String baseSKU = String.format("TSV-%03d-%03d-%03d", 
                product.getProductId(),
                color.getColorId(),
                size.getSizeId());
        
        
        String sku = baseSKU;
        int counter = 1;
        while (productVariantRepository.existsBySkuAndDeletedAtIsNull(sku)) {
            sku = baseSKU + "-" + counter;
            counter++;
        }
        return sku;
    }

    
    private String generateReadableSKU(Product product, com.datn.teeshirt.Entity.Color color,
            com.datn.teeshirt.Entity.Size size) {
        
        
        String colorName = convertVietnameseToLatin(color.getName()).substring(0, Math.min(3, color.getName().length())).toUpperCase();
        String sizeName = size.getName().toUpperCase();
        
        String baseSKU = String.format("TSV-%03d-%s-%s", 
                product.getProductId(),
                colorName,
                sizeName);
        
        
        String sku = baseSKU;
        int counter = 1;
        while (productVariantRepository.existsBySkuAndDeletedAtIsNull(sku)) {
            sku = baseSKU + "-" + counter;
            counter++;
        }
        return sku;
    }
    
    
    private String convertVietnameseToLatin(String text) {
        if (text == null || text.isEmpty()) return "";
        
        
        text = text.replaceAll("[àáảãạăằắẳẵặâầấẩẫậ]", "a");
        text = text.replaceAll("[èéẻẽẹêềếểễệ]", "e");
        text = text.replaceAll("[ìíỉĩị]", "i");
        text = text.replaceAll("[òóỏõọôồốổỗộơờớởỡợ]", "o");
        text = text.replaceAll("[ùúủũụưừứửữự]", "u");
        text = text.replaceAll("[ỳýỷỹỵ]", "y");
        text = text.replaceAll("[đ]", "d");
        
        
        text = text.replaceAll("[ÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬ]", "A");
        text = text.replaceAll("[ÈÉẺẼẸÊỀẾỂỄỆ]", "E");
        text = text.replaceAll("[ÌÍỈĨỊ]", "I");
        text = text.replaceAll("[ÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢ]", "O");
        text = text.replaceAll("[ÙÚỦŨỤƯỪỨỬỮỰ]", "U");
        text = text.replaceAll("[ỲÝỶỸỴ]", "Y");
        text = text.replaceAll("[Đ]", "D");
        
        return text;
    }

    
    private String generateUniqueSKU(Product product, com.datn.teeshirt.Entity.Color color,
            com.datn.teeshirt.Entity.Size size) {
        
        
        String timestamp = String.valueOf(System.currentTimeMillis()).substring(8); 
        
        String baseSKU = String.format("TSV-%03d-%03d-%03d-%s", 
                product.getProductId(),
                color.getColorId(),
                size.getSizeId(),
                timestamp);
        
        
        String sku = baseSKU;
        int counter = 1;
        while (productVariantRepository.existsBySkuAndDeletedAtIsNull(sku)) {
            String random = String.format("%03d", (int) (Math.random() * 1000));
            sku = baseSKU + "-" + random;
            counter++;
            if (counter > 10) { 
                sku = baseSKU + "-" + System.currentTimeMillis();
                break;
            }
        }
        return sku;
    }

    
    @Transactional
    public void bulkUpdatePrice(List<Long> variantIds, Double price) {
        List<ProductVariant> variants = productVariantRepository.findAllById(variantIds);

        for (ProductVariant variant : variants) {
            if (price != null) {
                variant.setPrice(BigDecimal.valueOf(price));
            }
        }

        productVariantRepository.saveAll(variants);
    }

    
    @Transactional
    public void bulkUpdateStock(List<Long> variantIds, Integer stock) {
        List<ProductVariant> variants = productVariantRepository.findAllById(variantIds);

        for (ProductVariant variant : variants) {
            if (stock != null) {
                variant.setQuantityInStock(stock);
            }
        }

        productVariantRepository.saveAll(variants);
    }

    
    @Transactional
    public void bulkDeleteVariants(List<Long> variantIds) {
        // Kiểm tra tất cả biến thể trước khi xóa
        for (Long variantId : variantIds) {
            List<OrderItem> orderItems = orderItemRepository.findByVariant_VariantId(variantId);
            
            // Kiểm tra xem có đơn hàng nào chưa giao thành công không
            boolean hasUncompletedOrders = orderItems.stream()
                .anyMatch(item -> {
                    String orderStatus = item.getOrder().getStatus();
                    // Chỉ cho phép xóa khi tất cả đơn hàng đã giao thành công
                    return !"delivered".equalsIgnoreCase(orderStatus) && 
                           !"cancelled".equalsIgnoreCase(orderStatus) && 
                           !"returned".equalsIgnoreCase(orderStatus);
                });
            
            if (hasUncompletedOrders) {
                // Tìm thông tin chi tiết về các đơn hàng chưa hoàn thành
                List<String> uncompletedOrderDetails = orderItems.stream()
                    .filter(item -> {
                        String orderStatus = item.getOrder().getStatus();
                        return !"delivered".equalsIgnoreCase(orderStatus) && 
                               !"cancelled".equalsIgnoreCase(orderStatus) && 
                               !"returned".equalsIgnoreCase(orderStatus);
                    })
                    .map(item -> String.format("Đơn hàng #%d (Trạng thái: %s)", 
                        item.getOrder().getOrderId(), 
                        getOrderStatusDisplayName(item.getOrder().getStatus())))
                    .collect(Collectors.toList());
                
                throw new RuntimeException("Không thể xóa biến thể ID " + variantId + 
                    " vì có " + uncompletedOrderDetails.size() + " đơn hàng chưa giao thành công:\n" + 
                    String.join("\n", uncompletedOrderDetails) + 
                    "\n\nChỉ có thể xóa biến thể khi tất cả đơn hàng đã giao thành công.");
            }
            
            // Kiểm tra xem biến thể có trong yêu cầu hoàn trả chưa hoàn thành không
            checkReturnRequestForVariant(variantId);
        }
        
        // Nếu tất cả biến thể đều có thể xóa, tiến hành xóa
        for (Long variantId : variantIds) {
            promotionProductRepository.deleteByVariantId(variantId);
            
            List<ProductImage> images = productImageRepository.findByVariant_VariantId(variantId);
            for (ProductImage image : images) {
                try {
                    cloudinaryService.deleteFile(image.getImageUrl());
                } catch (Exception e) {
                    System.err.println("Lỗi khi xóa ảnh từ Cloudinary: " + e.getMessage());
                }
            }
            productImageRepository.deleteAll(images);
            
            ProductVariant variant = productVariantRepository.findById(variantId).orElse(null);
            if (variant != null) {
                variant.setDeletedAt(LocalDateTime.now());
                // Không thêm chữ "delete" vào SKU nữa
                productVariantRepository.save(variant);
            }
        }
    }

    
    private String generateBarcode() {
        String barcode;
        do {
            
            
            String timestamp = String.valueOf(System.currentTimeMillis());
            String random = String.format("%03d", (int) (Math.random() * 1000));
            barcode = "TSV" + timestamp.substring(timestamp.length() - 9) + random;
        } while (productVariantRepository.existsByBarcodeAndDeletedAtIsNull(barcode));
        return barcode;
    }

    
    private String generateBarcodeWithInfo(Long productId, Long colorId, Long sizeId) {
        String barcode;
        do {
            
            String productStr;
            if (productId <= 999) {
                productStr = String.format("%03d", productId);
            } else {
                
                int hash = Math.abs(productId.hashCode()) % 1000;
                productStr = String.format("%03d", hash);
            }
            
            String colorStr = String.format("%03d", colorId);
            String sizeStr = String.format("%03d", sizeId);
            String timestamp = String.valueOf(System.currentTimeMillis()).substring(8); 
            String random = String.format("%03d", (int) (Math.random() * 1000));
            barcode = "TSV" + productStr + colorStr + sizeStr + timestamp + random;
        } while (productVariantRepository.existsByBarcodeAndDeletedAtIsNull(barcode));
        return barcode;
    }

    
    private String generateExtendedBarcode(Long productId, Long colorId, Long sizeId) {
        String barcode;
        do {
            
            String productStr = String.format("%06d", productId); 
            String colorStr = String.format("%03d", colorId);
            String sizeStr = String.format("%03d", sizeId);
            String timestamp = String.valueOf(System.currentTimeMillis()).substring(8);
            String random = String.format("%03d", (int) (Math.random() * 1000));
            barcode = "TSV" + productStr + colorStr + sizeStr + timestamp + random;
        } while (productVariantRepository.existsByBarcodeAndDeletedAtIsNull(barcode));
        return barcode;
    }

    public List<com.datn.teeshirt.Entity.Material> getAllMaterials() {
        return materialRepository.findAll();
    }

    public List<ProductDTO> getRelatedProducts(Long productId, int limit) {
        Product product = productRepository.findById(productId).orElse(null);
        if (product == null || product.getProductCategories() == null || product.getProductCategories().isEmpty()) {
            return new ArrayList<>();
        }
        
        Long categoryId = product.getProductCategories().get(0).getCategory().getCategoryId();
        Pageable pageable = PageRequest.of(0, limit);
        List<Product> related = productRepository.filter(categoryId, true, null, null, pageable)
                .stream().filter(p -> !p.getProductId().equals(productId)).collect(Collectors.toList());
        
        if (related.size() < limit) {
            int remaining = limit - related.size();
            List<Product> allOtherProducts = productRepository.findAllActiveExcludingCurrent(productId);
            
            allOtherProducts = allOtherProducts.stream()
                    .filter(p -> related.stream().noneMatch(rp -> rp.getProductId().equals(p.getProductId())))
                    .collect(Collectors.toList());
            Collections.shuffle(allOtherProducts);
            int additionalCount = Math.min(remaining, allOtherProducts.size());
            related.addAll(allOtherProducts.subList(0, additionalCount));
        }
        
        Collections.shuffle(related);
        return related.stream().limit(limit).map(this::toProductDTO).collect(Collectors.toList());
    }

    
    public List<ProductDTO> getRelatedProductss(Long productId, int limit) {
        try {
            
            Product currentProduct = productRepository.findById(productId).orElse(null);

            List<Product> relatedProducts = new ArrayList<>();

            
            if (currentProduct != null && currentProduct.getProductCategories() != null
                    && !currentProduct.getProductCategories().isEmpty()) {

                Long categoryId = currentProduct.getProductCategories().get(0).getCategory().getCategoryId();
                List<Product> sameCategoryProducts = productRepository.findByCategoryIdExcludingCurrent(categoryId,
                        productId);

                
                Collections.shuffle(sameCategoryProducts);
                int sameCategoryCount = Math.min(limit, sameCategoryProducts.size());
                relatedProducts.addAll(sameCategoryProducts.subList(0, sameCategoryCount));
            }

            
            if (relatedProducts.size() < limit) {
                int remaining = limit - relatedProducts.size();

                List<Product> allOtherProducts = productRepository.findAllActiveExcludingCurrent(productId);

                
                allOtherProducts = allOtherProducts.stream()
                        .filter(p -> relatedProducts.stream()
                                .noneMatch(rp -> rp.getProductId().equals(p.getProductId())))
                        .collect(Collectors.toList());

                
                Collections.shuffle(allOtherProducts);
                int additionalCount = Math.min(remaining, allOtherProducts.size());
                relatedProducts.addAll(allOtherProducts.subList(0, additionalCount));
            }

            
            Collections.shuffle(relatedProducts);

            
            return relatedProducts.stream()
                    .limit(limit)
                    .map(this::toProductDTO)
                    .collect(Collectors.toList());

        } catch (Exception e) {
            
            System.err.println("Lỗi khi lấy sản phẩm liên quan: " + e.getMessage());
            return new ArrayList<>();
        }
    }

    
    public ProductDTO getProductByBarcode(String barcode) {
        ProductVariant variant = productVariantRepository.findByBarcodeAndDeletedAtIsNull(barcode).orElse(null);
        if (variant == null)
            return null;
        Product product = variant.getProduct();
        return toProductDTO(product);
    }

    
    public List<ProductDTO> getProducts(int page, int size, String keyword, Long categoryId) {
        
        
        
        List<Product> products = productRepository.findAll();
        return products.stream()
                .filter(p -> (keyword == null || p.getName().toLowerCase().contains(keyword.toLowerCase()))
                        && (categoryId == null || p.getProductCategories().stream()
                                .anyMatch(c -> c.getCategory().getCategoryId().equals(categoryId))))
                .skip(page * size)
                .limit(size)
                .map(this::toProductDTO)
                .collect(Collectors.toList());
    }

    /**
     * Kiểm tra SKU đã tồn tại chưa
     */
    public boolean checkSkuExists(String sku) {
        return productVariantRepository.existsBySkuAndDeletedAtIsNull(sku);
    }

    /**
     * Kiểm tra Barcode đã tồn tại chưa
     */
    public boolean checkBarcodeExists(String barcode) {
        return productVariantRepository.existsByBarcode(barcode);
    }

    
    
    
    public List<FrontendProductDTO> getNewArrivals(int limit) {
        List<Product> products = productRepository.findTopByOrderByCreatedAtDesc(PageRequest.of(0, limit));
        return products.stream()
                .map(this::toFrontendProductDTO)
                .filter(dto -> dto != null)
                .collect(Collectors.toList());
    }
    
    
    public List<FrontendProductDTO> getTrendingProducts(int limit) {
        
        List<Product> products = productRepository.findTopByOrderByCreatedAtDesc(PageRequest.of(0, limit));
        return products.stream()
                .map(this::toFrontendProductDTO)
                .filter(dto -> dto != null)
                .collect(Collectors.toList());
    }
    
    
    public List<FrontendProductDTO> getHomeProducts(int limit) {
        List<Product> products = productRepository.findTopByOrderByCreatedAtDesc(PageRequest.of(0, limit));
        return products.stream()
                .map(this::toFrontendProductDTO)
                .filter(dto -> dto != null)
                .collect(Collectors.toList());
    }
    
    
    public List<FrontendProductDTO> getProductsByCategory(Long categoryId, int limit) {
        List<Product> products = productRepository.findByCategoryId(categoryId, PageRequest.of(0, limit));
        return products.stream()
                .map(this::toFrontendProductDTO)
                .filter(dto -> dto != null)
                .collect(Collectors.toList());
    }
    
    
    public List<FrontendProductDTO> getSaleProducts(int limit) {
        List<Product> products = productRepository.findDiscountedProducts(PageRequest.of(0, limit));
        return products.stream()
                .map(this::toFrontendProductDTO)
                .filter(dto -> dto != null)
                .collect(Collectors.toList());
    }
    
    
    private FrontendProductDTO toFrontendProductDTO(Product product) {
        
        if (product.getVariants() == null || product.getVariants().isEmpty()) {
            return null;
        }
        
        
        ProductVariant firstVariant = product.getVariants().stream()
                .filter(v -> v != null && v.getIsActive() != null && v.getIsActive())
                .findFirst()
                .orElse(null);
        
        if (firstVariant == null) {
            return null;
        }
        
        
        List<String> images = new ArrayList<>();
        if (product.getImages() != null) {
            images = product.getImages().stream()
                    .filter(img -> img != null && img.getImageUrl() != null)
                    .map(ProductImage::getImageUrl)
                    .collect(Collectors.toList());
        }
        
        
        List<String> badges = new ArrayList<>();
        if (product.getCreatedAt() != null && product.getCreatedAt().isAfter(LocalDateTime.now().minusDays(30))) {
            badges.add("new");
        }
        
        
        BigDecimal originalPrice = firstVariant.getPrice();
        BigDecimal finalPrice = firstVariant.getPrice();
        
        // Ưu tiên 1: Kiểm tra chương trình giảm giá (promotion) trước
        BigDecimal promotionPrice = getDynamicDiscountPrice(firstVariant);
        if (promotionPrice != null && promotionPrice.compareTo(BigDecimal.ZERO) > 0 && promotionPrice.compareTo(originalPrice) < 0) {
            finalPrice = promotionPrice;
            badges.add("sale");
            badges.add("promotion"); // Thêm badge để phân biệt với discount thường
        }
        // Ưu tiên 2: Nếu không có promotion, mới kiểm tra discountPrice trong variant
        else if (firstVariant.getDiscountPrice() != null && firstVariant.getDiscountPrice().compareTo(BigDecimal.ZERO) > 0 && firstVariant.getDiscountPrice().compareTo(originalPrice) < 0) {
            // Kiểm tra thời gian discount của variant
            LocalDateTime now = LocalDateTime.now();
            if (firstVariant.getDiscountPriceStartAt() != null && firstVariant.getDiscountPriceEndAt() != null &&
                !now.isBefore(firstVariant.getDiscountPriceStartAt()) && !now.isAfter(firstVariant.getDiscountPriceEndAt())) {
                finalPrice = firstVariant.getDiscountPrice();
                badges.add("sale");
            }
        }
        
        FrontendProductDTO dto = FrontendProductDTO.builder()
                .id(product.getProductId())
                .name(product.getName())
                .price(finalPrice)
                .originalPrice(originalPrice)
                .images(images)
                .badges(badges)
                .inStock(firstVariant.getQuantityInStock() != null && firstVariant.getQuantityInStock() > 0)
                .category(product.getProductCategories() != null ? 
                    product.getProductCategories().stream()
                        .filter(pc -> pc != null && pc.getCategory() != null)
                        .map(pc -> pc.getCategory().getName())
                        .findFirst()
                        .orElse("") : "")
                .build();
        
        dto.generateSlug();
        dto.calculateDiscountPercentage();
        
        return dto;
    }
    
    @Transactional
    public void updateProductStatus(Long productId, Boolean status) {
        Product product = productRepository.findById(productId)
            .orElseThrow(() -> new RuntimeException("Không tìm thấy sản phẩm với ID: " + productId));
        
        product.setStatus(status);
        productRepository.save(product);
    }

    /**
     * Validate dữ liệu sản phẩm trước khi lưu
     */
    private void validateProductData(ProductDTO productDTO) {
        Map<String, String> errors = new HashMap<>();
        
        // Validate tên sản phẩm
        ValidationUtils.validateProductName(productDTO.getName(), "name", errors);
        
        // Validate mô tả
        ValidationUtils.validateDescription(productDTO.getDescription(), "description", 2000, errors);
        
        // Validate mô tả ngắn
        ValidationUtils.validateDescription(productDTO.getShortDescription(), "shortDescription", 500, errors);
        
        // Validate giá cơ bản
        ValidationUtils.validatePrice(productDTO.getBasePrice(), "basePrice", errors);
        
        // Validate material
        if (productDTO.getMaterialId() == null) {
            errors.put("materialId", "Vui lòng chọn chất liệu");
        } else if (!materialRepository.existsById(productDTO.getMaterialId())) {
            errors.put("materialId", "Chất liệu không tồn tại");
        }
        
        // Nếu có lỗi, throw exception
        if (ValidationUtils.hasErrors(errors)) {
            String errorMessage = ValidationUtils.createErrorMessage(errors);
            throw new RuntimeException("Dữ liệu sản phẩm không hợp lệ: " + errorMessage);
        }
    }
    
    /**
     * Validate dữ liệu biến thể sản phẩm trước khi lưu
     */
    private void validateVariantData(ProductVariantDTO variantDTO) {
        Map<String, String> errors = new HashMap<>();
        
        // Validate tên biến thể
        if (variantDTO.getName() == null || variantDTO.getName().trim().isEmpty()) {
            errors.put("name", "Tên biến thể không được để trống");
        } else if (variantDTO.getName().trim().length() < 2) {
            errors.put("name", "Tên biến thể phải có ít nhất 2 ký tự");
        } else if (variantDTO.getName().trim().length() > 100) {
            errors.put("name", "Tên biến thể không được vượt quá 100 ký tự");
        }
        
        // Validate SKU
        ValidationUtils.validateSKU(variantDTO.getSku(), "sku", errors);
        
        // Validate barcode
        ValidationUtils.validateBarcode(variantDTO.getBarcode(), "barcode", errors);
        
        // Validate giá
        ValidationUtils.validatePrice(variantDTO.getPrice(), "price", errors);
        
        // Validate số lượng tồn kho
        ValidationUtils.validateStock(variantDTO.getQuantityInStock(), "quantityInStock", errors);
        
        
        // Nếu có lỗi, throw exception
        if (ValidationUtils.hasErrors(errors)) {
            String errorMessage = ValidationUtils.createErrorMessage(errors);
            throw new RuntimeException("Dữ liệu biến thể không hợp lệ: " + errorMessage);
        }
    }
}
