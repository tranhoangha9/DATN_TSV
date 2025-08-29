package com.datn.teeshirt.Service;

import com.datn.teeshirt.Entity.Order;
import com.datn.teeshirt.Entity.OrderItem;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
public class RefundCalculationService {

    /**
     * Tính tiền hoàn trả cho item có tính đến giảm giá của đơn hàng
     * Sử dụng cách tính tỷ lệ giảm giá cho từng item
     * Đồng nhất với logic JavaScript: sử dụng subtotalAmount (không bao gồm phí ship)
     * 
     * @param order Đơn hàng
     * @param orderItem Item trong đơn hàng
     * @param returnQuantity Số lượng hoàn trả
     * @return Số tiền hoàn trả đã tính giảm giá
     */
    public BigDecimal calculateRefundAmountWithDiscount(Order order, OrderItem orderItem, int returnQuantity) {
        // Kiểm tra dữ liệu đầu vào
        if (order == null || orderItem == null || returnQuantity <= 0) {
            return BigDecimal.ZERO;
        }

        // Nếu không có giảm giá, trả về giá gốc
        if (order.getDiscountAmount() == null || order.getDiscountAmount().compareTo(BigDecimal.ZERO) == 0) {
            return orderItem.getPriceAtPurchase().multiply(new BigDecimal(returnQuantity));
        }

        // Nếu tổng tiền gốc = 0, trả về 0
        if (order.getTotalAmount() == null || order.getTotalAmount().compareTo(BigDecimal.ZERO) == 0) {
            return BigDecimal.ZERO;
        }

        try {
            // Logic mới: Sử dụng subtotalAmount (không bao gồm phí ship) để tính tỷ lệ giảm giá
            // Đồng nhất với logic JavaScript
            // Tính subtotal từ totalAmount - shippingFee (vì Entity Order không có field subtotalAmount)
            BigDecimal shippingFee = order.getShippingFee() != null ? order.getShippingFee() : BigDecimal.ZERO;
            BigDecimal subtotalAmount = order.getTotalAmount().subtract(shippingFee);
            
            // Tính tỷ lệ đóng góp của item vào tổng giá trị sản phẩm (không bao gồm phí ship)
            BigDecimal itemContributionRatio = orderItem.getPriceAtPurchase()
                .divide(subtotalAmount, 4, RoundingMode.HALF_UP);

            // Tính phần giảm giá được áp dụng cho item
            BigDecimal itemDiscountAmount = order.getDiscountAmount()
                .multiply(itemContributionRatio);

            // Tính giá đã giảm cho item
            BigDecimal itemDiscountedPrice = orderItem.getPriceAtPurchase()
                .subtract(itemDiscountAmount);

            // Tính tiền hoàn trả
            BigDecimal refundAmount = itemDiscountedPrice.multiply(new BigDecimal(returnQuantity));

            // Làm tròn đến 2 chữ số thập phân (đơn vị tiền)
            return refundAmount.setScale(2, RoundingMode.HALF_UP);

        } catch (ArithmeticException e) {
            // Xử lý trường hợp chia cho 0 hoặc lỗi tính toán
            System.err.println("Lỗi tính toán tiền hoàn trả: " + e.getMessage());
            return orderItem.getPriceAtPurchase().multiply(new BigDecimal(returnQuantity));
        }
    }

    /**
     * Tính tiền hoàn trả cho item có tính đến giảm giá của đơn hàng
     * Sử dụng cách phân bổ giảm giá theo tỷ lệ từng item
     * Đồng nhất với logic JavaScript: sử dụng subtotalAmount (không bao gồm phí ship)
     * 
     * @param order Đơn hàng
     * @param orderItem Item trong đơn hàng
     * @param returnQuantity Số lượng hoàn trả
     * @return Số tiền hoàn trả đã tính giảm giá
     */
    public BigDecimal calculateRefundAmountWithProportionalDiscount(Order order, OrderItem orderItem, int returnQuantity) {
        // Kiểm tra dữ liệu đầu vào
        if (order == null || orderItem == null || returnQuantity <= 0) {
            return BigDecimal.ZERO;
        }

        // Nếu không có giảm giá, trả về giá gốc
        if (order.getDiscountAmount() == null || order.getDiscountAmount().compareTo(BigDecimal.ZERO) == 0) {
            return orderItem.getPriceAtPurchase().multiply(new BigDecimal(returnQuantity));
        }

        // Nếu tổng tiền gốc = 0, trả về 0
        if (order.getTotalAmount() == null || order.getTotalAmount().compareTo(BigDecimal.ZERO) == 0) {
            return BigDecimal.ZERO;
        }

        try {
            // Logic mới: Sử dụng subtotalAmount (không bao gồm phí ship) để tính tỷ lệ giảm giá
            // Đồng nhất với logic JavaScript
            // Tính subtotal từ totalAmount - shippingFee (vì Entity Order không có field subtotalAmount)
            BigDecimal shippingFee = order.getShippingFee() != null ? order.getShippingFee() : BigDecimal.ZERO;
            BigDecimal subtotalAmount = order.getTotalAmount().subtract(shippingFee);
            
            // Tính tỷ lệ đóng góp của item vào tổng giá trị sản phẩm (không bao gồm phí ship)
            BigDecimal itemContributionRatio = orderItem.getPriceAtPurchase()
                .divide(subtotalAmount, 4, RoundingMode.HALF_UP);

            // Tính phần giảm giá được áp dụng cho item
            BigDecimal itemDiscountAmount = order.getDiscountAmount()
                .multiply(itemContributionRatio);

            // Tính giá đã giảm cho item
            BigDecimal itemDiscountedPrice = orderItem.getPriceAtPurchase()
                .subtract(itemDiscountAmount);

            // Tính tiền hoàn trả
            BigDecimal refundAmount = itemDiscountedPrice.multiply(new BigDecimal(returnQuantity));

            // Làm tròn đến 2 chữ số thập phân (đơn vị tiền)
            return refundAmount.setScale(2, RoundingMode.HALF_UP);

        } catch (ArithmeticException e) {
            // Xử lý trường hợp chia cho 0 hoặc lỗi tính toán
            System.err.println("Lỗi tính toán tiền hoàn trả: " + e.getMessage());
            return orderItem.getPriceAtPurchase().multiply(new BigDecimal(returnQuantity));
        }
    }

    /**
     * Tính tổng tiền hoàn trả cho toàn bộ đơn hàng
     * 
     * @param order Đơn hàng
     * @param returnItems Danh sách items cần hoàn trả
     * @return Tổng tiền hoàn trả
     */
    public BigDecimal calculateTotalRefundAmount(Order order, java.util.List<com.datn.teeshirt.DTO.ReturnRequestDTO.ReturnRequestItemDTO> returnItems) {
        BigDecimal totalRefundAmount = BigDecimal.ZERO;

        for (com.datn.teeshirt.DTO.ReturnRequestDTO.ReturnRequestItemDTO itemDTO : returnItems) {
            // Tìm OrderItem tương ứng
            OrderItem orderItem = findOrderItemByVariantId(order, itemDTO.getVariantId());
            if (orderItem != null) {
                BigDecimal itemRefundAmount = calculateRefundAmountWithDiscount(order, orderItem, itemDTO.getReturnQuantity());
                totalRefundAmount = totalRefundAmount.add(itemRefundAmount);
            }
        }

        return totalRefundAmount.setScale(2, RoundingMode.HALF_UP);
    }

    /**
     * Tìm OrderItem theo variantId trong đơn hàng
     * 
     * @param order Đơn hàng
     * @param variantId ID của variant
     * @return OrderItem tương ứng hoặc null
     */
    private OrderItem findOrderItemByVariantId(Order order, Long variantId) {
        if (order.getOrderItems() == null) {
            return null;
        }

        return order.getOrderItems().stream()
            .filter(item -> item.getVariant() != null && 
                           item.getVariant().getVariantId().equals(variantId))
            .findFirst()
            .orElse(null);
    }

    /**
     * Lấy thông tin chi tiết về cách tính tiền hoàn trả
     * 
     * @param order Đơn hàng
     * @param orderItem Item trong đơn hàng
     * @param returnQuantity Số lượng hoàn trả
     * @return Thông tin chi tiết về cách tính
     */
    public String getRefundCalculationDetails(Order order, OrderItem orderItem, int returnQuantity) {
        if (order == null || orderItem == null) {
            return "Không thể tính toán: Dữ liệu không hợp lệ";
        }

        StringBuilder details = new StringBuilder();
        details.append("=== CHI TIẾT TÍNH TIỀN HOÀN TRẢ ===\n");
        details.append("Tổng tiền hàng gốc: ").append(formatCurrency(order.getTotalAmount())).append("\n");
        details.append("Số tiền giảm giá: ").append(formatCurrency(order.getDiscountAmount())).append("\n");
        details.append("Tiền thực tế khách trả: ").append(formatCurrency(order.getFinalAmount())).append("\n");
        details.append("Giá item gốc: ").append(formatCurrency(orderItem.getPriceAtPurchase())).append("\n");
        details.append("Số lượng hoàn trả: ").append(returnQuantity).append("\n");

        if (order.getDiscountAmount() != null && order.getDiscountAmount().compareTo(BigDecimal.ZERO) > 0) {
            // Logic mới: Sử dụng subtotalAmount (không bao gồm phí ship) để tính tỷ lệ giảm giá
            // Tính subtotal từ totalAmount - shippingFee (vì Entity Order không có field subtotalAmount)
            BigDecimal shippingFee = order.getShippingFee() != null ? order.getShippingFee() : BigDecimal.ZERO;
            BigDecimal subtotalAmount = order.getTotalAmount().subtract(shippingFee);
            
            BigDecimal discountRatio = order.getDiscountAmount()
                .divide(subtotalAmount, 4, RoundingMode.HALF_UP)
                .multiply(new BigDecimal("100"));
            
            details.append("Tổng tiền sản phẩm (subtotal): ").append(formatCurrency(subtotalAmount)).append("\n");
            details.append("Tỷ lệ giảm giá: ").append(discountRatio).append("%\n");
            
            // Tính giá item sau giảm giá theo logic mới
            BigDecimal itemContributionRatio = orderItem.getPriceAtPurchase()
                .divide(subtotalAmount, 4, RoundingMode.HALF_UP);
            BigDecimal itemDiscountAmount = order.getDiscountAmount()
                .multiply(itemContributionRatio);
            BigDecimal itemDiscountedPrice = orderItem.getPriceAtPurchase()
                .subtract(itemDiscountAmount);
            
            details.append("Tỷ lệ đóng góp của item: ").append(itemContributionRatio.multiply(new BigDecimal("100"))).append("%\n");
            details.append("Giảm giá được áp dụng cho item: ").append(formatCurrency(itemDiscountAmount)).append("\n");
            details.append("Giá item sau giảm: ").append(formatCurrency(itemDiscountedPrice)).append("\n");
            
            BigDecimal refundAmount = itemDiscountedPrice.multiply(new BigDecimal(returnQuantity));
            details.append("Tiền hoàn trả: ").append(formatCurrency(refundAmount)).append("\n");
        } else {
            BigDecimal refundAmount = orderItem.getPriceAtPurchase().multiply(new BigDecimal(returnQuantity));
            details.append("Tiền hoàn trả (không giảm giá): ").append(formatCurrency(refundAmount)).append("\n");
        }

        return details.toString();
    }

    /**
     * Format tiền tệ
     */
    private String formatCurrency(BigDecimal amount) {
        if (amount == null) {
            return "0 VNĐ";
        }
        return amount.toString() + " VNĐ";
    }
}
