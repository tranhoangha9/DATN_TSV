package com.datn.teeshirt.Service;

import java.awt.image.BufferedImage;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.datn.teeshirt.Entity.ProductVariant;
import com.datn.teeshirt.Repository.ProductVariantRepository;
import com.datn.teeshirt.Controller.API.QRCodeController.QRCodeData;
import com.datn.teeshirt.Controller.API.QRCodeController.ProductVariantDTO;
import com.datn.teeshirt.Controller.API.QRCodeController.VariantInfoDTO;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class QRCodeService {
    @Autowired
    ProductVariantRepository productVariantRepository;

    /**
     * tạo qr code cho biến thể sản phẩm
     */
    public byte[] generateQRCodeForVariant(Long variantId) throws Exception {
        ProductVariant variant = productVariantRepository.findById(variantId).orElseThrow(() -> new RuntimeException("Không tìm thấy biến thể sản phẩm"));
        String qrContent = createQRCodeContent(variant);
        return generateQRCodeImage(qrContent, 200, 200);
    }

    /*
     * tạo nội dung cho qr code
     */

     public String createQRCodeContent(ProductVariant variant) {
        StringBuilder content = new StringBuilder();
        content.append("TVS_VARIANT:").append(variant.getVariantId()).append("\n");
        content.append("SKU:").append(variant.getSku()).append("\n");
        content.append("BARCODE:").append(variant.getBarcode()).append("\n");
        content.append("PRODUCT:").append(variant.getProduct().getName()).append("\n");
        content.append("COLOR:").append(variant.getColor().getName()).append("\n");
        content.append("SIZE:").append(variant.getSize().getName()).append("\n");
        content.append("PRICE:").append(variant.getPrice()).append("\n");
        content.append("STOCK:").append(variant.getQuantityInStock()).append("\n");

        return content.toString();
     }

     /*
      * tạo qr code image từ text
      */
    public byte[] generateQRCodeImage(String text, int width, int height) throws Exception {
        QRCodeWriter qrCodeWriter = new QRCodeWriter();
        BitMatrix bitMatrix = qrCodeWriter.encode(text, BarcodeFormat.QR_CODE, width, height);

        BufferedImage bufferedImage = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        
        for (int x = 0; x < width; x++) {
            for (int y = 0; y < height; y++) {
                bufferedImage.setRGB(x, y, bitMatrix.get(x, y) ? 0xFF000000 : 0xFFFFFFFF);
            }
        }
        
        java.io.ByteArrayOutputStream baos = new java.io.ByteArrayOutputStream();
        javax.imageio.ImageIO.write(bufferedImage, "PNG", baos);
        return baos.toByteArray();
    }

    /**
     * Tạo QR codes cho nhiều biến thể
     */
    public List<QRCodeData> generateQRCodesForVariants(List<Long> variantIds) throws Exception {
        return variantIds.stream()
            .map(variantId -> {
                try {
                    ProductVariant variant = productVariantRepository.findById(variantId)
                        .orElseThrow(() -> new RuntimeException("Không tìm thấy biến thể: " + variantId));
                    
                    byte[] qrCodeImage = generateQRCodeForVariant(variantId);
                    String qrCodeUrl = "data:image/png;base64," + java.util.Base64.getEncoder().encodeToString(qrCodeImage);
                    
                    return new QRCodeData(variantId, qrCodeUrl, variant.getSku(), variant.getBarcode());
                } catch (Exception e) {
                    throw new RuntimeException("Lỗi tạo QR code cho variant " + variantId, e);
                }
            })
            .collect(Collectors.toList());
    }

    /**
     * Lấy danh sách biến thể của sản phẩm
     */
    public List<ProductVariantDTO> getProductVariants(Long productId) {
        List<ProductVariant> variants = productVariantRepository.findByProduct_ProductIdAndDeletedAtIsNull(productId);
        
        return variants.stream()
            .map(variant -> new ProductVariantDTO(
                variant.getVariantId(),
                variant.getSku(),
                variant.getBarcode(),
                variant.getColor().getName(),
                variant.getSize().getName(),
                variant.getPrice().doubleValue(),
                variant.getQuantityInStock()
            ))
            .collect(Collectors.toList());
    }

    /**
     * Lấy thông tin biến thể theo ID (cho counter-sale)
     */
    public VariantInfoDTO getVariantInfo(Long variantId) {
        try {
            ProductVariant variant = productVariantRepository.findById(variantId)
                .orElse(null);
            
            if (variant != null && variant.getDeletedAt() == null) {
                return new VariantInfoDTO(
                    variant.getVariantId(),
                    variant.getSku(),
                    variant.getBarcode(),
                    variant.getProduct().getName(),
                    variant.getColor().getName(),
                    variant.getSize().getName(),
                    variant.getPrice().doubleValue(),
                    variant.getQuantityInStock()
                );
            }
            return null;
        } catch (Exception e) {
            return null;
        }
    }
}