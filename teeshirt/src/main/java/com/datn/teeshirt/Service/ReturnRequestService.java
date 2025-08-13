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

    public boolean createReturnRequest(ReturnRequestDTO returnRequestDTO, Long customerId) {
        try {
            // Kiểm tra order có tồn tại và thuộc về customer này không
            Optional<Order> orderOpt = orderRepository.findById(returnRequestDTO.getOrderId());
            if (!orderOpt.isPresent()) {
                return false;
            }

            Order order = orderOpt.get();

            // Sử dụng OrderPermissionService để validate
            if (!orderPermissionService.canCustomerRequestReturn(order, customerId)) {
                return false;
            }

            // Kiểm tra đơn hàng đã hoàn trả chưa (chỉ cho phép 1 lần)
            ReturnRequest existingReturn = returnRequestRepository.findByOrderId(order.getOrderId());
            if (existingReturn != null) {
                return false; // Đã có return request rồi
            }
            
            // Kiểm tra trạng thái đơn hàng phải là "delivered"
            if (!"delivered".equals(order.getStatus())) {
                return false; // Chỉ cho phép hoàn trả đơn hàng đã giao thành công
            }

            Customer customer = customerRepository.findById(customerId).orElse(null);
            if (customer == null) {
                return false;
            }

            // Tạo return request
            // Tính tổng số lượng sản phẩm hoàn trả
            int totalReturnQuantity = 0;
            if (returnRequestDTO.getReturnItems() != null) {
                for (ReturnRequestDTO.ReturnRequestItemDTO itemDTO : returnRequestDTO.getReturnItems()) {
                    if (itemDTO.getReturnQuantity() != null) {
                        totalReturnQuantity += itemDTO.getReturnQuantity();
                    }
                }
            }

            // Parse returnType từ DTO (String)
            ReturnRequest.ReturnType type = ReturnRequest.ReturnType.refund;
            if (returnRequestDTO.getReturnType() != null) {
                try {
                    type = ReturnRequest.ReturnType.valueOf(returnRequestDTO.getReturnType().toLowerCase());
                } catch (Exception ignored) {
                }
            }
            // Lấy deadline info từ OrderTrackingService
            LocalDateTime deadline = orderTrackingService.getReturnDeadline(order);
            boolean withinDeadline = orderTrackingService.canReturn(order);
            long daysLeft = orderTrackingService.getDaysLeftForReturn(order);
            
            // Tạo detailed note với deadline info
            String detailedNote = returnRequestDTO.getReturnNote();
            if (deadline != null) {
                detailedNote += String.format(" [DEADLINE:%s|WITHIN_DEADLINE:%s|DAYS_LEFT:%d]",
                    deadline.toString(), withinDeadline, daysLeft);
            }
            
            ReturnRequest returnRequest = ReturnRequest.builder()
                    .order(order)
                    .customer(customer)
                    .returnReason(returnRequestDTO.getReturnReason())
                    .returnNote(detailedNote)
                    .returnImages(returnRequestDTO.getReturnImages())
                    .returnType(type)
                    .returnStatus(ReturnRequest.ReturnStatus.pending)
                    .requestDate(LocalDateTime.now())
                    .returnQuantity(totalReturnQuantity > 0 ? totalReturnQuantity : 1)
                    .build();

            // Tính tổng tiền hoàn trả
            BigDecimal totalRefundAmount = BigDecimal.ZERO;

            // Lưu return request trước
            returnRequest = returnRequestRepository.save(returnRequest);

            // Tạo return request items
            if (returnRequestDTO.getReturnItems() != null) {
                for (ReturnRequestDTO.ReturnRequestItemDTO itemDTO : returnRequestDTO.getReturnItems()) {
                    ProductVariant variant = productVariantRepository.findById(itemDTO.getVariantId()).orElse(null);
                    if (variant == null) {
                        continue;
                    }

                    // Tìm order item để lấy giá
                    OrderItem orderItem = order.getOrderItems().stream()
                            .filter(oi -> oi.getVariant().getVariantId().equals(itemDTO.getVariantId()))
                            .findFirst()
                            .orElse(null);

                    if (orderItem != null && itemDTO.getReturnQuantity() != null &&
                            itemDTO.getReturnQuantity() <= orderItem.getQuantity() && itemDTO.getReturnQuantity() > 0) {
                        
                        // Kiểm tra số lượng hoàn trả không được vượt quá số lượng đã mua
                        if (itemDTO.getReturnQuantity() > orderItem.getQuantity()) {
                            System.err.println("Số lượng hoàn trả vượt quá số lượng đã mua: " + 
                                itemDTO.getReturnQuantity() + " > " + orderItem.getQuantity());
                            continue;
                        }

                        // Xác định ProductCondition từ chuỗi
                        ReturnRequestItem.ProductCondition productCondition = ReturnRequestItem.ProductCondition.NEW;

                        if (itemDTO.getProductCondition() != null) {
                            try {
                                // Thử parse enum từ string
                                productCondition = ReturnRequestItem.ProductCondition
                                        .valueOf(itemDTO.getProductCondition());
                            } catch (IllegalArgumentException e) {
                                // Nếu không parse được, mặc định là DAMAGED và ghi vào reason
                                productCondition = ReturnRequestItem.ProductCondition.DAMAGED;
                                String reason = itemDTO.getItemReturnReason();
                                if (reason == null) {
                                    reason = "Tình trạng khác: " + itemDTO.getProductCondition();
                                } else {
                                    reason += " | Tình trạng khác: " + itemDTO.getProductCondition();
                                }
                                itemDTO.setItemReturnReason(reason);
                            }
                        }

                        ReturnRequestItem returnRequestItem = ReturnRequestItem.builder()
                                .returnRequest(returnRequest)
                                .variant(variant)
                                .returnQuantity(itemDTO.getReturnQuantity())
                                .returnReason(itemDTO.getItemReturnReason())
                                .productCondition(productCondition) // Thêm tình trạng sản phẩm
                                .build();

                        returnRequestItemRepository.save(returnRequestItem);

                        // Tính tiền hoàn trả cho item này
                        BigDecimal itemRefundAmount = orderItem.getPriceAtPurchase()
                                .multiply(new BigDecimal(itemDTO.getReturnQuantity()));
                        totalRefundAmount = totalRefundAmount.add(itemRefundAmount);
                    }
                }
            }

            // Cập nhật tổng tiền hoàn trả
            returnRequest.setRefundAmount(totalRefundAmount);
            returnRequestRepository.save(returnRequest);

            return true;

        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }

    // Overload cho multipart/form-data
    public String createReturnRequest(Long orderId, String reason, String description, String productsJson,
            List<MultipartFile> images, Long customerId, String returnType) {
        try {
            // Parse productsJson thành List<ReturnRequestDTO.ReturnRequestItemDTO>
            ObjectMapper mapper = new ObjectMapper();
            List<ReturnRequestDTO.ReturnRequestItemDTO> items = mapper.readValue(productsJson,
                    new TypeReference<List<ReturnRequestDTO.ReturnRequestItemDTO>>() {
                    });
            for (ReturnRequestDTO.ReturnRequestItemDTO item : items) {
            }
            ReturnRequestDTO dto = new ReturnRequestDTO();
            dto.setOrderId(orderId);
            dto.setReturnReason(reason);
            dto.setReturnNote(description);
            dto.setReturnItems(items);
            dto.setReturnType(returnType);
            // Xử lý ảnh nếu có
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
            
            // Kiểm tra đơn hàng đã hoàn trả chưa
            ReturnRequest existingReturn = returnRequestRepository.findByOrderId(dto.getOrderId());
            if (existingReturn != null) {
                return "Đơn hàng này đã được hoàn trả rồi";
            }
            
            // Kiểm tra trạng thái đơn hàng
            Order order = orderRepository.findById(dto.getOrderId()).orElse(null);
            if (order == null) {
                return "Không tìm thấy đơn hàng";
            }
            
            if (!"delivered".equals(order.getStatus())) {
                return "Chỉ cho phép hoàn trả đơn hàng đã giao thành công";
            }
            
            // Gọi method chính để lưu
            boolean success = createReturnRequest(dto, customerId);
            return success ? "ok" : "Không thể tạo yêu cầu hoàn trả";
        } catch (Exception e) {
            e.printStackTrace();
            return "Đã xảy ra lỗi khi xử lý dữ liệu yêu cầu hoàn trả";
        }
    }

    public List<ReturnRequest> getReturnRequestsByCustomer(Long customerId) {
        return returnRequestRepository.findByCustomerIdOrderByRequestDateDesc(customerId);
    }

    // Trả về danh sách ReturnRequestDTO cho 1 customer
    public List<ReturnRequestDTO> getReturnRequestDTOsByCustomer(Long customerId) {
        List<ReturnRequest> entities = getReturnRequestsByCustomer(customerId);
        List<ReturnRequestDTO> dtos = new java.util.ArrayList<>();
        for (ReturnRequest entity : entities) {
            dtos.add(toDTO(entity));
        }
        return dtos;
    }

    // Chuyển đổi entity sang DTO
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
        // Map return items nếu cần
        // (Bổ sung nếu entity có getReturnRequestItems)
        return dto;
    }

    // Admin duyệt yêu cầu trả hàng
    public boolean approveReturnRequest(Long id, String adminNote) {
        Optional<ReturnRequest> opt = returnRequestRepository.findById(id);
        if (opt.isPresent()) {
            ReturnRequest req = opt.get();
            if (req.getReturnStatus() == ReturnRequest.ReturnStatus.pending) {
                // Cập nhật trạng thái return
                req.setReturnStatus(ReturnRequest.ReturnStatus.approved);
                req.setAdminNote(adminNote);
                req.setProcessedDate(LocalDateTime.now());

                // Cập nhật trạng thái refund
                if (req.getReturnType() == ReturnRequest.ReturnType.refund) {
                    req.setRefundStatus(ReturnRequest.RefundStatus.pending);
                    
                    // Tự động xử lý hoàn tiền nếu có thông tin thanh toán
                    try {
                        processRefundPayment(req);
                    } catch (Exception e) {
                        System.err.println("Lỗi xử lý hoàn tiền: " + e.getMessage());
                        // Vẫn duyệt yêu cầu nhưng ghi log lỗi hoàn tiền
                        req.setAdminNote(req.getAdminNote() + " | Lỗi hoàn tiền: " + e.getMessage());
                    }
                }

                // Trả lại số lượng hàng cho từng sản phẩm trong return request
                if (req.getReturnRequestItems() != null && !req.getReturnRequestItems().isEmpty()) {
                    for (var returnItem : req.getReturnRequestItems()) {
                        ProductVariant variant = returnItem.getVariant();
                        if (variant != null) {
                            // Cộng lại số lượng đã trừ khi tạo đơn hàng
                            variant.setQuantityInStock(variant.getQuantityInStock() + returnItem.getReturnQuantity());
                            productVariantRepository.save(variant);
                            
                            System.out.println("Đã trả lại " + returnItem.getReturnQuantity() + " sản phẩm " + 
                                (variant.getProduct() != null ? variant.getProduct().getName() : "Unknown") + 
                                " cho variant ID: " + variant.getVariantId() + " từ return request ID: " + req.getReturnId());
                        }
                    }
                }

                returnRequestRepository.save(req);
                
                // Cập nhật order status thành "returned" qua OrderService
                orderService.updateOrderStatus(req.getOrder().getOrderId(), "returned", 
                    "Admin chấp nhận trả hàng: " + adminNote, "admin", false);
                
                return true;
            }
        }
        return false;
    }

    /**
     * Xử lý hoàn tiền tự động cho yêu cầu trả hàng
     */
    private void processRefundPayment(ReturnRequest returnRequest) {
        // Lấy thông tin thanh toán từ đơn hàng
        Order order = returnRequest.getOrder();
        if (order == null || returnRequest.getRefundAmount() == null) {
            throw new RuntimeException("Thiếu thông tin đơn hàng hoặc số tiền hoàn trả");
        }

        // Kiểm tra phương thức thanh toán
        String paymentMethod = order.getOrderType(); // "online" hoặc "offline"
        
        if ("online".equals(paymentMethod)) {
            // Hoàn tiền qua VNPay hoặc cổng thanh toán khác
            processOnlineRefund(returnRequest);
        } else {
            // Hoàn tiền tiền mặt hoặc chuyển khoản thủ công
            processOfflineRefund(returnRequest);
        }
    }

    /**
     * Xử lý hoàn tiền online
     */
    private void processOnlineRefund(ReturnRequest returnRequest) {
        // TODO: Tích hợp với VNPay API để hoàn tiền
        // Hiện tại chỉ ghi log, cần implement sau
        System.out.println("Cần implement hoàn tiền online cho return request ID: " + returnRequest.getReturnId());
        
        // Tạm thời đánh dấu là đã xử lý thủ công
        returnRequest.setRefundStatus(ReturnRequest.RefundStatus.completed);
        returnRequest.setAdminNote(returnRequest.getAdminNote() + " | Hoàn tiền online - cần xử lý thủ công");
    }

    /**
     * Xử lý hoàn tiền offline
     */
    private void processOfflineRefund(ReturnRequest returnRequest) {
        // Ghi log để admin xử lý thủ công
        returnRequest.setRefundStatus(ReturnRequest.RefundStatus.pending);
        returnRequest.setAdminNote(returnRequest.getAdminNote() + " | Hoàn tiền offline - cần xử lý thủ công");
    }

    /**
     * Admin xử lý hoàn tiền thủ công
     */
    public boolean processRefundManually(Long returnRequestId, String refundMethod, String transactionId, String note) {
        Optional<ReturnRequest> opt = returnRequestRepository.findById(returnRequestId);
        if (opt.isPresent()) {
            ReturnRequest req = opt.get();
            
            // Chỉ cho phép xử lý khi trạng thái là approved và loại là refund
            if (req.getReturnStatus() == ReturnRequest.ReturnStatus.approved && 
                req.getReturnType() == ReturnRequest.ReturnType.refund) {
                
                // Cập nhật trạng thái hoàn tiền
                req.setRefundStatus(ReturnRequest.RefundStatus.completed);
                
                // Ghi log phương thức hoàn tiền
                String adminNote = "Hoàn tiền thủ công | Phương thức: " + refundMethod;
                if (transactionId != null && !transactionId.trim().isEmpty()) {
                    adminNote += " | Mã giao dịch: " + transactionId;
                }
                if (note != null && !note.trim().isEmpty()) {
                    adminNote += " | Ghi chú: " + note;
                }
                
                req.setAdminNote(req.getAdminNote() != null ? req.getAdminNote() + " | " + adminNote : adminNote);
                req.setProcessedDate(LocalDateTime.now());
                
                returnRequestRepository.save(req);
                return true;
            }
        }
        return false;
    }

    /**
     * Admin xử lý đổi hàng thủ công
     */
    public boolean processExchangeManually(Long returnRequestId, Long newVariantId, Integer quantity, String note) {
        Optional<ReturnRequest> opt = returnRequestRepository.findById(returnRequestId);
        if (opt.isPresent()) {
            ReturnRequest req = opt.get();
            
            // Chỉ cho phép xử lý khi trạng thái là approved và loại là exchange
            if (req.getReturnStatus() == ReturnRequest.ReturnStatus.approved && 
                req.getReturnType() == ReturnRequest.ReturnType.exchange) {
                
                // Kiểm tra sản phẩm mới có tồn tại và có đủ số lượng không
                ProductVariant newVariant = productVariantRepository.findById(newVariantId).orElse(null);
                if (newVariant == null || newVariant.getQuantityInStock() < quantity) {
                    return false;
                }
                
                // Trừ tồn kho của sản phẩm mới
                newVariant.setQuantityInStock(newVariant.getQuantityInStock() - quantity);
                productVariantRepository.save(newVariant);
                
                // Cập nhật thông tin đổi hàng
                req.setExchangeVariant(newVariant);
                req.setReturnQuantity(quantity);
                
                // Ghi log đổi hàng
                String adminNote = "Đổi hàng thủ công | Sản phẩm mới: " + 
                    (newVariant.getProduct() != null ? newVariant.getProduct().getName() : "Unknown") +
                    " | Số lượng: " + quantity;
                if (note != null && !note.trim().isEmpty()) {
                    adminNote += " | Ghi chú: " + note;
                }
                
                req.setAdminNote(req.getAdminNote() != null ? req.getAdminNote() + " | " + adminNote : adminNote);
                req.setProcessedDate(LocalDateTime.now());
                
                returnRequestRepository.save(req);
                return true;
            }
        }
        return false;
    }

    /**
     * Lấy danh sách sản phẩm có thể đổi
     */
    public List<Map<String, Object>> getAvailableProductsForExchange(Long returnRequestId) {
        List<Map<String, Object>> result = new ArrayList<>();
        
        Optional<ReturnRequest> opt = returnRequestRepository.findById(returnRequestId);
        if (opt.isPresent()) {
            ReturnRequest req = opt.get();
            
            // Lấy danh sách sản phẩm có tồn kho > 0
            List<ProductVariant> availableVariants = productVariantRepository
                .findByQuantityInStockGreaterThanAndIsActiveTrueAndDeletedAtIsNull(0);
            
            for (ProductVariant variant : availableVariants) {
                Map<String, Object> productInfo = new HashMap<>();
                productInfo.put("variantId", variant.getVariantId());
                productInfo.put("productName", variant.getProduct() != null ? variant.getProduct().getName() : "Unknown");
                productInfo.put("variantName", variant.getName());
                productInfo.put("color", variant.getColor() != null ? variant.getColor().getName() : "");
                productInfo.put("size", variant.getSize() != null ? variant.getSize().getName() : "");
                productInfo.put("quantityInStock", variant.getQuantityInStock());
                productInfo.put("price", variant.getPrice());
                
                result.add(productInfo);
            }
        }
        
        return result;
    }

    // Admin từ chối yêu cầu trả hàng
    public boolean rejectReturnRequest(Long id, String reason) {
        Optional<ReturnRequest> opt = returnRequestRepository.findById(id);
        if (opt.isPresent()) {
            ReturnRequest req = opt.get();
            if (req.getReturnStatus() == ReturnRequest.ReturnStatus.pending) {
                req.setReturnStatus(ReturnRequest.ReturnStatus.rejected);
                req.setAdminNote(reason);
                req.setProcessedDate(LocalDateTime.now());
                returnRequestRepository.save(req);
                return true;
            }
        }
        return false;
    }

    // Hoàn tất yêu cầu trả hàng (sau khi đã hoàn tiền hoặc đổi hàng)
    public boolean completeReturnRequest(Long id, String adminNote) {
        Optional<ReturnRequest> opt = returnRequestRepository.findById(id);
        if (opt.isPresent()) {
            ReturnRequest req = opt.get();
            // Chỉ cho phép hoàn tất khi trạng thái là approved
            if (req.getReturnStatus() != ReturnRequest.ReturnStatus.approved) {
                return false;
            }
            req.setReturnStatus(ReturnRequest.ReturnStatus.completed);
            req.setCompletedDate(LocalDateTime.now());
            // Cập nhật trạng thái refund nếu là hoàn tiền
            if (req.getReturnType() == ReturnRequest.ReturnType.refund) {
                req.setRefundStatus(ReturnRequest.RefundStatus.completed);
            }
            if (adminNote != null && !adminNote.trim().isEmpty()) {
                req.setAdminNote(req.getAdminNote() != null ? req.getAdminNote() + " | " + adminNote : adminNote);
            }
            returnRequestRepository.save(req);
            return true;
        }
        return false;
    }

    // Admin hoặc khách hủy yêu cầu trả hàng
    public boolean cancelReturnRequest(Long id, String note) {
        Optional<ReturnRequest> opt = returnRequestRepository.findById(id);
        if (opt.isPresent()) {
            ReturnRequest req = opt.get();
            if (req.getReturnStatus() == ReturnRequest.ReturnStatus.pending) {
                req.setReturnStatus(ReturnRequest.ReturnStatus.cancelled);
                req.setAdminNote(note);
                req.setProcessedDate(LocalDateTime.now());
                returnRequestRepository.save(req);
                return true;
            }
        }
        return false;
    }

    // Lấy danh sách yêu cầu trả hàng (lọc theo trạng thái)
    public List<ReturnRequest> getReturnRequests(String status) {
        if (status == null || status.isEmpty()) {
            return returnRequestRepository.findAll();
        }
        try {
            ReturnRequest.ReturnStatus st = ReturnRequest.ReturnStatus.valueOf(status.toLowerCase());
            return returnRequestRepository.findByReturnStatusOrderByRequestDateDesc(st);
        } catch (Exception e) {
            return returnRequestRepository.findAll();
        }
    }

    // Lấy chi tiết yêu cầu trả hàng
    public ReturnRequest getReturnRequestDetail(Long id) {
        return returnRequestRepository.findById(id).orElse(null);
    }
    
    // Lấy return request theo orderId
    public ReturnRequest getReturnRequestByOrderId(Long orderId) {
        return returnRequestRepository.findByOrderId(orderId);
    }

    public List<ReturnRequestDTO> getReturnRequestDTOs(String status) {
        List<ReturnRequest> entities = getReturnRequests(status);
        List<ReturnRequestDTO> dtos = new java.util.ArrayList<>();
        for (ReturnRequest entity : entities) {
            dtos.add(toDTO(entity));
        }
        return dtos;
    }

    public ReturnRequestDTO getReturnRequestDTODetail(Long id) {
        ReturnRequest entity = getReturnRequestDetail(id);
        if (entity == null)
            return null;
        return toDTO(entity);
    }

    /**
     * Lấy chi tiết yêu cầu trả hàng đầy đủ cho giao diện quản trị
     */
    public java.util.Map<String, Object> getReturnRequestDetailFull(Long id) {
        java.util.Map<String, Object> result = new java.util.HashMap<>();
        ReturnRequest rr = getReturnRequestDetail(id);
        if (rr == null)
            return null;
        // Thông tin cơ bản
        result.put("returnId", rr.getReturnId());
        result.put("orderId", rr.getOrder().getOrderId());
        result.put("customerId", rr.getCustomer().getCustomerId());
        result.put("customerName", rr.getCustomer().getName());
        result.put("customerPhone", rr.getCustomer().getPhone());
        result.put("customerEmail", rr.getCustomer().getEmail());
        result.put("requestDate", rr.getRequestDate());
        result.put("returnReason", rr.getReturnReason());
        result.put("refundAmount", rr.getRefundAmount());
        result.put("returnStatus", rr.getReturnStatus() != null ? rr.getReturnStatus().name() : null);
        result.put("returnType", rr.getReturnType() != null ? rr.getReturnType().name() : null);
        result.put("refundStatus", rr.getRefundStatus() != null ? rr.getRefundStatus().name() : null);
        result.put("returnQuantity", rr.getReturnQuantity());
        result.put("returnImages", rr.getReturnImages());
        result.put("returnNote", rr.getReturnNote());
        result.put("adminNote", rr.getAdminNote());
        result.put("processedDate", rr.getProcessedDate());
        result.put("completedDate", rr.getCompletedDate());
        // Nhân viên xử lý
        if (rr.getProcessedBy() != null) {
            result.put("processedBy", rr.getProcessedBy().getFullName());
        }
        // Thông tin đơn hàng
        Order order = rr.getOrder();
        result.put("orderDate", order.getCreatedAt());
        result.put("orderStatus", order.getStatus());
        result.put("orderType", order.getOrderType());
        result.put("orderTotal", order.getTotalAmount());
        result.put("orderFinalAmount", order.getFinalAmount());
        // Sản phẩm hoàn trả (theo từng item)
        java.util.List<java.util.Map<String, Object>> items = new java.util.ArrayList<>();
        java.util.List<ReturnRequestItem> returnItems = returnRequestItemRepository
                .findByReturnRequestId(rr.getReturnId());
        for (ReturnRequestItem item : returnItems) {
            java.util.Map<String, Object> itemMap = new java.util.HashMap<>();
            ProductVariant variant = item.getVariant();
            Product product = variant.getProduct();
            itemMap.put("productName", product.getName());
            itemMap.put("variantName", variant.getName());
            itemMap.put("color", variant.getColor() != null ? variant.getColor().getName() : null);
            itemMap.put("size", variant.getSize() != null ? variant.getSize().getName() : null);
            itemMap.put("returnQuantity", item.getReturnQuantity());
            itemMap.put("productCondition",
                    item.getProductCondition() != null ? item.getProductCondition().name() : null);
            itemMap.put("returnReason", item.getReturnReason());
            // Lấy giá mua từ OrderItem
            java.util.List<OrderItem> orderItems = orderItemRepository.findByOrder_OrderId(order.getOrderId());
            java.math.BigDecimal price = null;
            for (OrderItem oi : orderItems) {
                if (oi.getVariant().getVariantId().equals(variant.getVariantId())) {
                    price = oi.getPriceAtPurchase();
                    break;
                }
            }
            itemMap.put("priceAtPurchase", price);
            // Hình ảnh sản phẩm (lấy theo variant, nếu không có thì lấy theo product)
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
        // (Có thể bổ sung lịch sử xử lý, liên hệ... nếu có bảng tương ứng)
        return result;
    }

    public long countByStatus(String status) {
        try {
            ReturnRequest.ReturnStatus st = ReturnRequest.ReturnStatus.valueOf(status.toLowerCase());
            return returnRequestRepository.countByReturnStatus(st);
        } catch (Exception e) {
            return 0;
        }
    }
    
    // === NEW WORKFLOW HELPER METHODS ===
    
    /**
     * Parse deadline info từ ReturnRequest.returnNote
     */
    public boolean isWithinDeadline(ReturnRequest returnRequest) {
        if (returnRequest.getReturnNote() == null) {
            return false;
        }
        
        java.util.regex.Pattern pattern = java.util.regex.Pattern.compile("WITHIN_DEADLINE:([^|\\]]+)");
        java.util.regex.Matcher matcher = pattern.matcher(returnRequest.getReturnNote());
        
        if (matcher.find()) {
            return Boolean.parseBoolean(matcher.group(1));
        }
        return false;
    }
    
    /**
     * Lấy số ngày còn lại từ ReturnRequest.returnNote
     */
    public long getDaysLeft(ReturnRequest returnRequest) {
        if (returnRequest.getReturnNote() == null) {
            return 0;
        }
        
        java.util.regex.Pattern pattern = java.util.regex.Pattern.compile("DAYS_LEFT:(\\d+)");
        java.util.regex.Matcher matcher = pattern.matcher(returnRequest.getReturnNote());
        
        if (matcher.find()) {
            return Long.parseLong(matcher.group(1));
        }
        return 0;
    }
    
    /**
     * Reject return request
     */
    public boolean rejectReturnRequest(Long id, String adminNote, String rejectedBy) {
        Optional<ReturnRequest> opt = returnRequestRepository.findById(id);
        if (opt.isPresent()) {
            ReturnRequest req = opt.get();
            if (req.getReturnStatus() == ReturnRequest.ReturnStatus.pending) {
                req.setReturnStatus(ReturnRequest.ReturnStatus.rejected);
                req.setAdminNote(adminNote);
                req.setProcessedDate(LocalDateTime.now());
                returnRequestRepository.save(req);
                
                // Cập nhật order status về delivered (reject return)
                orderService.updateOrderStatus(req.getOrder().getOrderId(), "delivered", 
                    "Admin từ chối trả hàng: " + adminNote, rejectedBy, false);
                    
                return true;
            }
        }
        return false;
    }

    public Page<ReturnRequestDTO> searchAndPage(String status, String keyword, Pageable pageable) {
        ReturnRequest.ReturnStatus st = null;
        if (status != null && !status.isEmpty()) {
            try {
                st = ReturnRequest.ReturnStatus.valueOf(status.toLowerCase());
            } catch (Exception ignored) {
            }
        }
        Page<ReturnRequest> page = returnRequestRepository.searchByStatusAndKeyword(st, keyword, pageable);
        return page.map(this::toDTO);
    }
}
