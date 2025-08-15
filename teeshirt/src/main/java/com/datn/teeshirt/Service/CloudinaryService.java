package com.datn.teeshirt.Service;

import java.io.IOException;
import java.util.Map;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.datn.teeshirt.Utils.FileUploadValidator;

@Service
public class CloudinaryService {

    @Autowired
    private Cloudinary cloudinary;

    /**
     * Upload file lên Cloudinary với validation
     */
    public String uploadFile(MultipartFile file, String folder) throws IOException {
        
        FileUploadValidator.validateFile(file);

        try {
            
            String originalFilename = file.getOriginalFilename();
            String sanitizedFilename = FileUploadValidator.sanitizeFilename(originalFilename);
            String extension = getFileExtension(sanitizedFilename);
            String uniqueFilename = UUID.randomUUID().toString() + extension;

            
            @SuppressWarnings("unchecked")
            Map<String, Object> uploadResult = cloudinary.uploader().upload(
                    file.getBytes(),
                    ObjectUtils.asMap(
                            "public_id", folder + "/" + uniqueFilename,
                            "resource_type", "image",
                            "transformation", "f_auto,q_auto", 
                            "access_mode", "authenticated", 
                            "invalidate", true 
                    ));

            return (String) uploadResult.get("secure_url");

        } catch (IOException e) {
            throw new IOException("Lỗi khi upload file lên Cloudinary: " + e.getMessage());
        } catch (Exception e) {
            throw new RuntimeException("Lỗi không xác định khi upload file: " + e.getMessage());
        }
    }

    /**
     * Xóa file từ Cloudinary
     */
    public boolean deleteFile(String imageUrl) {
        try {
            
            String publicId = extractPublicIdFromUrl(imageUrl);

            if (publicId != null) {
                @SuppressWarnings("unchecked")
                Map<String, Object> deleteResult = cloudinary.uploader().destroy(
                        publicId,
                        ObjectUtils.asMap("resource_type", "image"));

                return "ok".equals(deleteResult.get("result"));
            }

            return false;

        } catch (Exception e) {
            
            System.err.println("Lỗi khi xóa file từ Cloudinary: " + e.getMessage());
            return false;
        }
    }

    /**
     * Lấy extension từ filename
     */
    private String getFileExtension(String filename) {
        if (filename == null || filename.lastIndexOf(".") == -1) {
            return "";
        }
        return filename.substring(filename.lastIndexOf("."));
    }

    /**
     * Extract public_id từ Cloudinary URL
     */
    private String extractPublicIdFromUrl(String imageUrl) {
        try {
            
            
            String[] parts = imageUrl.split("/upload/");
            if (parts.length == 2) {
                String afterUpload = parts[1];
                
                if (afterUpload.contains("/v")) {
                    afterUpload = afterUpload.substring(afterUpload.indexOf("/v") + 2);
                    afterUpload = afterUpload.substring(afterUpload.indexOf("/") + 1);
                }
                
                return afterUpload.substring(0, afterUpload.lastIndexOf("."));
            }
        } catch (Exception e) {
            
            System.err.println("Không thể extract public_id từ URL: " + imageUrl);
        }
        return null;
    }
}