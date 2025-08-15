package com.datn.teeshirt.Controller.API.AdminAPI;

import com.datn.teeshirt.Controller.ResponseObject;
import com.datn.teeshirt.DTO.ReturnRequestDTO;
import com.datn.teeshirt.Service.ReturnRequestService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/return-requests")
public class ReturnRequestAdminAPI {

    @Autowired
    private ReturnRequestService returnRequestService;

    
    @GetMapping
    public ResponseEntity<ResponseObject> getAllReturnRequests(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        
        try {
            Pageable pageable = PageRequest.of(page, size, Sort.by("requestDate").descending());
            Page<ReturnRequestDTO> returnRequests = returnRequestService.getAllReturnRequestsForAdmin(pageable);
            
            return ResponseEntity.ok(ResponseObject.builder()
                    .status("ok")
                    .message("Lấy danh sách yêu cầu hoàn trả thành công")
                    .data(returnRequests)
                    .build());
        } catch (Exception e) {
            return ResponseEntity.ok(ResponseObject.builder()
                    .status("error")
                    .message("Lỗi: " + e.getMessage())
                    .build());
        }
    }

    
    @GetMapping("/{returnId}")
    public ResponseEntity<ResponseObject> getReturnRequestDetail(@PathVariable Long returnId) {
        try {
            ReturnRequestDTO returnRequest = returnRequestService.getReturnRequestDetailForAdmin(returnId);
            
            if (returnRequest != null) {
                return ResponseEntity.ok(ResponseObject.builder()
                        .status("ok")
                        .message("Lấy chi tiết yêu cầu hoàn trả thành công")
                        .data(returnRequest)
                        .build());
            } else {
                return ResponseEntity.ok(ResponseObject.builder()
                        .status("error")
                        .message("Không tìm thấy yêu cầu hoàn trả")
                        .build());
            }
        } catch (Exception e) {
            return ResponseEntity.ok(ResponseObject.builder()
                    .status("error")
                    .message("Lỗi: " + e.getMessage())
                    .build());
        }
    }

    
    @PostMapping("/{returnId}/approve")
    public ResponseEntity<ResponseObject> approveReturnRequest(
            @PathVariable Long returnId,
            @RequestBody Map<String, String> request) {
        
        try {
            String adminNote = request.get("adminNote");
            String result = returnRequestService.approveReturnRequest(returnId, adminNote);
            
            if (result.equals("success")) {
                return ResponseEntity.ok(ResponseObject.builder()
                        .status("ok")
                        .message("Duyệt yêu cầu hoàn trả thành công")
                        .build());
            } else {
                return ResponseEntity.ok(ResponseObject.builder()
                        .status("error")
                        .message(result)
                        .build());
            }
        } catch (Exception e) {
            return ResponseEntity.ok(ResponseObject.builder()
                    .status("error")
                    .message("Lỗi: " + e.getMessage())
                    .build());
        }
    }

    
    @PostMapping("/{returnId}/reject")
    public ResponseEntity<ResponseObject> rejectReturnRequest(
            @PathVariable Long returnId,
            @RequestBody Map<String, String> request) {
        
        try {
            String rejectionReason = request.get("rejectionReason");
            String adminNote = request.get("adminNote");
            String result = returnRequestService.rejectReturnRequest(returnId, rejectionReason, adminNote);
            
            if (result.equals("success")) {
                return ResponseEntity.ok(ResponseObject.builder()
                        .status("ok")
                        .message("Từ chối yêu cầu hoàn trả thành công")
                        .build());
            } else {
                return ResponseEntity.ok(ResponseObject.builder()
                        .status("error")
                        .message(result)
                        .build());
        }
        } catch (Exception e) {
            return ResponseEntity.ok(ResponseObject.builder()
                    .status("error")
                    .message("Lỗi: " + e.getMessage())
                    .build());
        }
    }

    
    @PostMapping("/{returnId}/complete")
    public ResponseEntity<ResponseObject> completeReturnRequest(
            @PathVariable Long returnId,
            @RequestBody Map<String, String> request) {
        
        try {
            String adminNote = request.get("adminNote");
            String result = returnRequestService.completeReturnRequest(returnId, adminNote);
            
            if (result.equals("success")) {
                return ResponseEntity.ok(ResponseObject.builder()
                        .status("ok")
                        .message("Hoàn tất yêu cầu hoàn trả thành công")
                        .build());
            } else {
                return ResponseEntity.ok(ResponseObject.builder()
                        .status("error")
                        .message(result)
                        .build());
            }
        } catch (Exception e) {
            return ResponseEntity.ok(ResponseObject.builder()
                    .status("error")
                    .message("Lỗi: " + e.getMessage())
                    .build());
        }
    }
}
