package com.datn.teeshirt.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.Map;
import java.util.HashMap;
import java.util.ArrayList;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.datn.teeshirt.DTO.ReturnRequestDTO;
import com.datn.teeshirt.Entity.Customer;
import com.datn.teeshirt.Entity.Order;
import com.datn.teeshirt.Entity.OrderItem;
import com.datn.teeshirt.Entity.Product;
import com.datn.teeshirt.Entity.ProductVariant;
import com.datn.teeshirt.Entity.ReturnRequest;
import com.datn.teeshirt.Entity.ReturnRequestItem;
import com.datn.teeshirt.Entity.ProductImage;
import com.datn.teeshirt.Repository.CustomerRepository;
import com.datn.teeshirt.Repository.OrderItemRepository;
import com.datn.teeshirt.Repository.OrderRepository;
import com.datn.teeshirt.Repository.ProductImageRepository;
import com.datn.teeshirt.Repository.ProductRepository;
import com.datn.teeshirt.Repository.ProductVariantRepository;
import com.datn.teeshirt.Repository.ReturnRequestItemRepository;
import com.datn.teeshirt.Repository.ReturnRequestRepository;
import com.datn.teeshirt.Repository.EmployeeRepository;
import com.datn.teeshirt.Service.OrderPermissionService;
import com.datn.teeshirt.Service.OrderTrackingService;
import com.datn.teeshirt.Service.OrderService;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.web.multipart.MultipartFile;

@Service
@Transactional
public class ReturnRequestService {

    @Autowired
    private ReturnRequestRepository returnRequestRepository;
    
    @Autowired
    private OrderPermissionService orderPermissionService;
    
    @Autowired
    private OrderTrackingService orderTrackingService;
    
    @Autowired
    private OrderService orderService;

    @Autowired
    private ReturnRequestItemRepository returnRequestItemRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private ProductImageRepository productImageRepository;
    @Autowired
    private OrderItemRepository orderItemRepository;
    @Autowired
    private ProductVariantRepository productVariantRepository;

    public boolean createReturnRequestInternal(ReturnRequestDTO returnRequestDTO, Long customerId) {
        try {
            
            Optional<Order> orderOpt = orderRepository.findById(returnRequestDTO.getOrderId());
            if (!orderOpt.isPresent()) {
                return false;
            }

            Order order = orderOpt.get();

            
            if (!orderPermissionService.canCustomerRequestReturn(order, customerId)) {
                return false;
            }

            
            ReturnRequest existingReturn = returnRequestRepository.findByOrderId(order.getOrderId());
            if (existingReturn != null) {
                return false; 
            }
            
            
            if (!"delivered".equals(order.getStatus())) {
                return false; 
            }

            Customer customer = customerRepository.findById(customerId).orElse(null);
            if (customer == null) {
                return false;
            }

            
            ReturnRequest returnRequest = ReturnRequest.builder()
                    .order(order)
                    .customer(customer)
                    .returnReason(returnRequestDTO.getReturnReason())
                    .returnType(ReturnRequest.ReturnType.valueOf(returnRequestDTO.getReturnType()))
                    .returnQuantity(returnRequestDTO.getReturnItems().stream()
                            .mapToInt(item -> item.getReturnQuantity())
                            .sum())
                    .returnNote(returnRequestDTO.getReturnNote())
                    .returnImages(returnRequestDTO.getReturnImages())
                    .requestDate(LocalDateTime.now())
                    .build();

            returnRequestRepository.save(returnRequest);

            
            BigDecimal totalRefundAmount = BigDecimal.ZERO;
                for (ReturnRequestDTO.ReturnRequestItemDTO itemDTO : returnRequestDTO.getReturnItems()) {
                    ProductVariant variant = productVariantRepository.findById(itemDTO.getVariantId()).orElse(null);
                    if (variant == null) {
                        continue;
                    }

                
                OrderItem orderItem = orderItemRepository.findByOrder_OrderIdAndVariant_VariantId(
                        order.getOrderId(), variant.getVariantId()).stream().findFirst().orElse(null);
                if (orderItem == null) {
                    continue;
                }

                
                if (itemDTO.getReturnQuantity() > orderItem.getQuantity()) {
                    continue; 
                        }

                        ReturnRequestItem returnRequestItem = ReturnRequestItem.builder()
                                .returnRequest(returnRequest)
                                .variant(variant)
                                .returnQuantity(itemDTO.getReturnQuantity())
                                .returnReason(itemDTO.getItemReturnReason())
                        .productCondition(itemDTO.getProductCondition() != null ? 
                            ReturnRequestItem.ProductCondition.valueOf(itemDTO.getProductCondition()) : null)
                                .build();

                        returnRequestItemRepository.save(returnRequestItem);

                        
                        BigDecimal itemRefundAmount = orderItem.getPriceAtPurchase()
                                .multiply(new BigDecimal(itemDTO.getReturnQuantity()));
                        totalRefundAmount = totalRefundAmount.add(itemRefundAmount);
            }

            
            returnRequest.setRefundAmount(totalRefundAmount);
            returnRequestRepository.save(returnRequest);

            return true;

        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }

    
    public String createReturnRequest(Long orderId, String reason, String description, String productsJson,
            List<MultipartFile> images, Long customerId, String returnType) {
        try {
            
            ObjectMapper mapper = new ObjectMapper();
            List<ReturnRequestDTO.ReturnRequestItemDTO> items = mapper.readValue(productsJson,
                    new TypeReference<List<ReturnRequestDTO.ReturnRequestItemDTO>>() {
                    });
            
            
            for (ReturnRequestDTO.ReturnRequestItemDTO item : items) {
                
                OrderItem orderItem = orderItemRepository.findByOrder_OrderIdAndVariant_VariantId(
                    orderId, item.getVariantId()).stream().findFirst().orElse(null);
                
                if (orderItem == null) {
                    return "Không tìm thấy sản phẩm trong đơn hàng";
                }
                
                if (item.getReturnQuantity() > orderItem.getQuantity()) {
                    return "Số lượng hoàn trả không thể vượt quá số lượng đã mua";
                }
            }
            ReturnRequestDTO dto = new ReturnRequestDTO();
            dto.setOrderId(orderId);
            dto.setReturnReason(reason);
            dto.setReturnNote(description);
            dto.setReturnItems(items);
            dto.setReturnType(returnType);
            
            if (images != null && !images.isEmpty()) {

                StringBuilder sb = new StringBuilder();
                for (MultipartFile file : images) {
                    String fileName = file.getOriginalFilename();

                    sb.append("/images/return/").append(fileName).append(",");
                }
                if (sb.length() > 0)
                    sb.setLength(sb.length() - 1);
                dto.setReturnImages(sb.toString());
            }
            
            
            ReturnRequest existingReturn = returnRequestRepository.findByOrderId(dto.getOrderId());
            if (existingReturn != null) {
                return "Đơn hàng này đã được hoàn trả rồi";
            }
            
            
            Order order = orderRepository.findById(dto.getOrderId()).orElse(null);
            if (order == null) {
                return "Không tìm thấy đơn hàng";
            }
            
            if (!"delivered".equals(order.getStatus())) {
                return "Chỉ cho phép hoàn trả đơn hàng đã giao thành công";
            }
            
            
            boolean success = createReturnRequestInternal(dto, customerId);
            return success ? "ok" : "Không thể tạo yêu cầu hoàn trả";
        } catch (Exception e) {
            e.printStackTrace();
            return "Đã xảy ra lỗi khi xử lý dữ liệu yêu cầu hoàn trả";
        }
    }

    public List<ReturnRequest> getReturnRequestsByCustomer(Long customerId) {
        return returnRequestRepository.findByCustomerIdOrderByRequestDateDesc(customerId);
    }

    
    public List<ReturnRequestDTO> getReturnRequestDTOsByCustomer(Long customerId) {
        List<ReturnRequest> entities = getReturnRequestsByCustomer(customerId);
        List<ReturnRequestDTO> dtos = new java.util.ArrayList<>();
        for (ReturnRequest entity : entities) {
            dtos.add(toDTO(entity));
        }
        return dtos;
    }

    
    public ReturnRequestDTO toDTO(ReturnRequest entity) {
        if (entity == null)
            return null;
        ReturnRequestDTO dto = new ReturnRequestDTO();
        dto.setReturnId(entity.getReturnId());
        dto.setOrderId(entity.getOrder() != null ? entity.getOrder().getOrderId() : null);
        dto.setCustomerId(entity.getCustomer() != null ? entity.getCustomer().getCustomerId() : null);
        dto.setReturnReason(entity.getReturnReason());
        dto.setReturnStatus(entity.getReturnStatus() != null ? entity.getReturnStatus().name() : null);
        dto.setReturnType(entity.getReturnType() != null ? entity.getReturnType().name() : null);
        dto.setRefundAmount(entity.getRefundAmount());
        dto.setRefundStatus(entity.getRefundStatus() != null ? entity.getRefundStatus().name() : null);
        dto.setReturnQuantity(entity.getReturnQuantity());
        dto.setRequestDate(entity.getRequestDate() != null ? entity.getRequestDate().toString() : null);
        dto.setReturnNote(entity.getReturnNote());
        dto.setReturnImages(entity.getReturnImages());
        
        
        if (entity.getCustomer() != null) {
            dto.setCustomerName(entity.getCustomer().getName());
            dto.setCustomerPhone(entity.getCustomer().getPhone());
            dto.setCustomerEmail(entity.getCustomer().getEmail());
        }
        
        
        if (entity.getOrder() != null) {
            dto.setOrderDate(entity.getOrder().getCreatedAt() != null ? entity.getOrder().getCreatedAt().toString() : null);
            dto.setOrderStatus(entity.getOrder().getStatus());
            dto.setOrderType(entity.getOrder().getOrderType());
            dto.setOrderTotal(entity.getOrder().getTotalAmount());
            dto.setOrderFinalAmount(entity.getOrder().getFinalAmount());
        }
        
        
        dto.setAdminNote(entity.getAdminNote());
        
        
        if (entity.getReturnStatus() == ReturnRequest.ReturnStatus.rejected && entity.getAdminNote() != null) {
            if (entity.getAdminNote().contains(" - Lý do từ chối: ")) {
                String[] parts = entity.getAdminNote().split(" - Lý do từ chối: ");
                if (parts.length > 1) {
                    dto.setRejectionReason(parts[1]);
                }
            }
        }
        
        
        if (entity.getProcessedDate() != null) {
            String processedDateStr = entity.getProcessedDate().toString();
            switch (entity.getReturnStatus()) {
                case approved:
                    dto.setApprovedDate(processedDateStr);
                    break;
                case rejected:
                    dto.setRejectedDate(processedDateStr);
                    break;
                case completed:
                    dto.setCompletedDate(processedDateStr);
                    break;
                default:
                    break;
            }
        }
        
        
        if (entity.getReturnRequestItems() != null && !entity.getReturnRequestItems().isEmpty()) {
            List<ReturnRequestDTO.ReturnRequestItemDTO> itemDTOs = new ArrayList<>();
            int totalQuantity = 0;
            BigDecimal totalAmount = BigDecimal.ZERO;
            
            for (ReturnRequestItem item : entity.getReturnRequestItems()) {
                ReturnRequestDTO.ReturnRequestItemDTO itemDTO = new ReturnRequestDTO.ReturnRequestItemDTO();
                itemDTO.setVariantId(item.getVariant() != null ? item.getVariant().getVariantId() : null);
                itemDTO.setReturnQuantity(item.getReturnQuantity());
                itemDTO.setItemReturnReason(item.getReturnReason());
                itemDTO.setProductCondition(item.getProductCondition() != null ? item.getProductCondition().name() : null);
                
                
                if (item.getVariant() != null) {
                    itemDTO.setSku(item.getVariant().getSku());
                    itemDTO.setPrice(item.getVariant().getPrice());
                    
                    if (item.getVariant().getProduct() != null) {
                        itemDTO.setProductName(item.getVariant().getProduct().getName());
                    }
                    
                    if (item.getVariant().getColor() != null) {
                        itemDTO.setColor(item.getVariant().getColor().getName());
                    }
                    
                    if (item.getVariant().getSize() != null) {
                        itemDTO.setSize(item.getVariant().getSize().getName());
                    }
                    
                    
                    List<String> images = new ArrayList<>();
                    List<ProductImage> productImages = productImageRepository.findByVariant_VariantId(item.getVariant().getVariantId());
                    for (ProductImage image : productImages) {
                        images.add(image.getImageUrl());
                    }
                    itemDTO.setImages(images);
                }
                
                itemDTOs.add(itemDTO);
                totalQuantity += item.getReturnQuantity();
                if (item.getVariant() != null && item.getVariant().getPrice() != null) {
                    totalAmount = totalAmount.add(item.getVariant().getPrice().multiply(new BigDecimal(item.getReturnQuantity())));
                }
            }
            
            dto.setReturnItems(itemDTOs);
            dto.setProductCount(totalQuantity);
            dto.setTotalAmount(totalAmount);
        }
        
        return dto;
    }

    /**
     * Lấy chi tiết yêu cầu hoàn trả cho customer với thông tin đầy đủ
     */
    public java.util.Map<String, Object> getReturnRequestDetailForCustomer(Long orderId) {
        java.util.Map<String, Object> result = new java.util.HashMap<>();
        ReturnRequest rr = returnRequestRepository.findByOrderId(orderId);
        if (rr == null) {
            return null;
        }
        
        
        result.put("returnId", rr.getReturnId());
        result.put("returnStatus", rr.getReturnStatus() != null ? rr.getReturnStatus().name() : null);
        result.put("returnReason", rr.getReturnReason());
        result.put("returnNote", rr.getReturnNote());
        result.put("requestDate", rr.getRequestDate());
        result.put("refundAmount", rr.getRefundAmount());
        result.put("adminNote", rr.getAdminNote());
        result.put("processedDate", rr.getProcessedDate());
        
        
        java.util.List<java.util.Map<String, Object>> items = new java.util.ArrayList<>();
        java.util.List<ReturnRequestItem> returnItems = returnRequestItemRepository
                .findByReturnRequestId(rr.getReturnId());
        
        for (ReturnRequestItem item : returnItems) {
            java.util.Map<String, Object> itemMap = new java.util.HashMap<>();
            ProductVariant variant = item.getVariant();
            Product product = variant.getProduct();
            
            itemMap.put("variantId", variant.getVariantId());
            itemMap.put("productName", product.getName());
            itemMap.put("variantName", variant.getName());
            itemMap.put("sku", variant.getSku());
            itemMap.put("color", variant.getColor() != null ? variant.getColor().getName() : null);
            itemMap.put("size", variant.getSize() != null ? variant.getSize().getName() : null);
            itemMap.put("returnQuantity", item.getReturnQuantity());
            itemMap.put("productCondition", item.getProductCondition() != null ? item.getProductCondition().name() : null);
            itemMap.put("itemReturnReason", item.getReturnReason());
            
            
            java.util.List<OrderItem> orderItems = orderItemRepository.findByOrder_OrderId(orderId);
            java.math.BigDecimal price = null;
            for (OrderItem oi : orderItems) {
                if (oi.getVariant().getVariantId().equals(variant.getVariantId())) {
                    price = oi.getPriceAtPurchase();
                    break;
                }
            }
            itemMap.put("priceAtPurchase", price);
            
            
            java.util.List<String> images = new java.util.ArrayList<>();
            java.util.List<com.datn.teeshirt.Entity.ProductImage> variantImgs = productImageRepository
                    .findByVariant_VariantId(variant.getVariantId());
            if (variantImgs != null && !variantImgs.isEmpty()) {
                for (com.datn.teeshirt.Entity.ProductImage img : variantImgs) {
                    images.add(img.getImageUrl());
                }
            } else {
                java.util.List<com.datn.teeshirt.Entity.ProductImage> productImgs = productImageRepository
                        .findByProduct_ProductId(product.getProductId());
                for (com.datn.teeshirt.Entity.ProductImage img : productImgs) {
                    images.add(img.getImageUrl());
                }
            }
            itemMap.put("images", images);
            items.add(itemMap);
        }
        
        result.put("returnItems", items);
        result.put("returnImages", rr.getReturnImages());
        
        return result;
    }
    
    /**
     * Lấy return request theo orderId
     */
    public ReturnRequest getReturnRequestByOrderId(Long orderId) {
        return returnRequestRepository.findByOrderId(orderId);
    }

    /**
     * Hủy yêu cầu hoàn trả (chỉ khi status = pending)
     */
    public boolean cancelReturnRequest(Long returnId, Long customerId) {
        Optional<ReturnRequest> opt = returnRequestRepository.findById(returnId);
        if (opt.isPresent()) {
            ReturnRequest req = opt.get();
            
            if (req.getReturnStatus() == ReturnRequest.ReturnStatus.pending && 
                req.getCustomer() != null && req.getCustomer().getCustomerId().equals(customerId)) {
                req.setReturnStatus(ReturnRequest.ReturnStatus.canceled);
                req.setProcessedDate(LocalDateTime.now());
                returnRequestRepository.save(req);
                return true;
            }
        }
        return false;
    }

    

    /**
     * Lấy danh sách yêu cầu hoàn trả cho admin
     */
    public Page<ReturnRequestDTO> getAllReturnRequestsForAdmin(Pageable pageable) {
        Page<ReturnRequest> returnRequests = returnRequestRepository.findAll(pageable);
        return returnRequests.map(this::toDTO);
    }

    /**
     * Lấy chi tiết yêu cầu hoàn trả cho admin
     */
    public ReturnRequestDTO getReturnRequestDetailForAdmin(Long returnId) {
        ReturnRequest returnRequest = returnRequestRepository.findById(returnId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy yêu cầu hoàn trả"));
        
        return toDTO(returnRequest);
    }

    /**
     * Duyệt yêu cầu hoàn trả
     */
    @Transactional
    public String approveReturnRequest(Long returnId, String adminNote) {
        try {
            ReturnRequest returnRequest = returnRequestRepository.findById(returnId)
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy yêu cầu hoàn trả"));
            
            if (!returnRequest.getReturnStatus().equals(ReturnRequest.ReturnStatus.pending)) {
                return "Yêu cầu hoàn trả không ở trạng thái chờ duyệt";
            }
            
            
            returnRequest.setReturnStatus(ReturnRequest.ReturnStatus.approved);
            returnRequest.setAdminNote(adminNote);
            returnRequest.setProcessedDate(LocalDateTime.now());
            
            returnRequestRepository.save(returnRequest);
            
            return "success";
        } catch (Exception e) {
            return "Lỗi: " + e.getMessage();
        }
    }

    /**
     * Từ chối yêu cầu hoàn trả
     */
    @Transactional
    public String rejectReturnRequest(Long returnId, String rejectionReason, String adminNote) {
        try {
            ReturnRequest returnRequest = returnRequestRepository.findById(returnId)
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy yêu cầu hoàn trả"));
            
            if (!returnRequest.getReturnStatus().equals(ReturnRequest.ReturnStatus.pending)) {
                return "Yêu cầu hoàn trả không ở trạng thái chờ duyệt";
            }
            
            
            returnRequest.setReturnStatus(ReturnRequest.ReturnStatus.rejected);
            
            String fullNote = adminNote + " - Lý do từ chối: " + rejectionReason;
            returnRequest.setAdminNote(fullNote);
            returnRequest.setProcessedDate(LocalDateTime.now());
            
            returnRequestRepository.save(returnRequest);
            
            return "success";
        } catch (Exception e) {
            return "Lỗi: " + e.getMessage();
        }
    }

    /**
     * Hoàn tất yêu cầu hoàn trả
     */
    @Transactional
    public String completeReturnRequest(Long returnId, String adminNote) {
        try {
            ReturnRequest returnRequest = returnRequestRepository.findById(returnId)
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy yêu cầu hoàn trả"));
            
            if (!returnRequest.getReturnStatus().equals(ReturnRequest.ReturnStatus.approved)) {
                return "Yêu cầu hoàn trả phải ở trạng thái đã duyệt";
            }
            
            
            returnRequest.setReturnStatus(ReturnRequest.ReturnStatus.completed);
            returnRequest.setAdminNote(adminNote);
            returnRequest.setProcessedDate(LocalDateTime.now());
            
            
            Order order = returnRequest.getOrder();
            order.setStatus("returned");
            orderRepository.save(order);
            
            
            for (ReturnRequestItem item : returnRequest.getReturnRequestItems()) {
                ProductVariant variant = item.getVariant();
                variant.setQuantityInStock(variant.getQuantityInStock() + item.getReturnQuantity());
                productVariantRepository.save(variant);
            }
            
            returnRequestRepository.save(returnRequest);
            
            return "success";
        } catch (Exception e) {
            return "Lỗi: " + e.getMessage();
        }
    }
}
