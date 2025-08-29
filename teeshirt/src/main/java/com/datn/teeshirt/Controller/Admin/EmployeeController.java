package com.datn.teeshirt.Controller.Admin;

import java.time.LocalDate;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.datn.teeshirt.Controller.ResponseObject;
import com.datn.teeshirt.DTO.EmployeeDTO;
import com.datn.teeshirt.Service.EmployeeService;
import com.datn.teeshirt.Utils.SecurityUtils;

import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;


@RestController
@RequestMapping("/api/employees")
public class EmployeeController {

    @Autowired
    private EmployeeService employeeService;

    
    @GetMapping
    public ResponseEntity<Page<EmployeeDTO>> getEmployees(
        @RequestParam(required = false) String searchTerm,
        @RequestParam(required = false) String status,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size
    ) {
        // Chỉ admin mới có thể truy cập API này
        if (!SecurityUtils.isAdmin()) {
            return ResponseEntity.status(403).build();
        }
        Page<EmployeeDTO> result = employeeService.searchEmployees(searchTerm, status, startDate, endDate, PageRequest.of(page, size));
        return ResponseEntity.ok(result);
    }

    
    @GetMapping("/{id}")
    public ResponseEntity<EmployeeDTO> getEmployee(@PathVariable Long id) {
        // Chỉ admin mới có thể truy cập API này
        if (!SecurityUtils.isAdmin()) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(employeeService.getEmployeeById(id));
    }

    
    @GetMapping("/me")
    public ResponseEntity<EmployeeDTO> getCurrentEmployee() {
        // Nhân viên và admin đều có thể truy cập API này để xem thông tin của chính mình
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String currentEmail = null;
        if (authentication != null && authentication.getPrincipal() instanceof UserDetails) {
            currentEmail = ((UserDetails) authentication.getPrincipal()).getUsername();
        }
        if (currentEmail == null) {
            return ResponseEntity.badRequest().build();
        }
        EmployeeDTO dto = employeeService.findByEmail(currentEmail)
                .map(EmployeeDTO::fromEntity)
                .orElse(null);
        if (dto == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(dto);
    }

    
    @PostMapping
    public ResponseEntity<ResponseObject> addEmployee(@RequestBody @Valid EmployeeDTO employeeDTO, BindingResult result) {
        
        // Chỉ admin mới có thể truy cập API này
        if (!SecurityUtils.isAdmin()) {
            return ResponseEntity.status(403).build();
        }
        
        try {
            employeeService.createEmployee(employeeDTO);
            return ResponseEntity.ok(new ResponseObject("ok", "Thêm nhân viên thành công", employeeDTO));
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("error", "Lỗi khi thêm nhân viên", e.getMessage()));
        }
    }

    
    @PutMapping("/{id}")
    public ResponseEntity<ResponseObject> updateEmployee(
        @PathVariable Long id,
        @RequestBody @Valid EmployeeDTO employeeDTO,
        BindingResult bindingResult) {
        if (bindingResult.hasErrors()) {
            StringBuilder errorMsg = new StringBuilder();
            bindingResult.getFieldErrors().forEach(err -> {
                errorMsg.append(err.getDefaultMessage()).append("; ");
            });
            return ResponseEntity.ok(new ResponseObject("error", errorMsg.toString(), null));
        }
        try {
            employeeService.updateEmployee(id, employeeDTO);
            return ResponseEntity.ok(new ResponseObject("ok", "Cập nhật thành công", null));
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("error", e.getMessage(), null));
        }
    }

    
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteEmployee(@PathVariable Long id) {
        employeeService.setEmployeeInactive(id);
        return ResponseEntity.noContent().build();
    }
    
    /**
     * Khóa tài khoản employee
     */
    @PostMapping("/{id}/deactivate")
    public ResponseEntity<ResponseObject> deactivateEmployee(@PathVariable Long id) {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            String currentEmail = authentication != null ? authentication.getName() : null;
            
            if (currentEmail == null) {
                return ResponseEntity.ok(new ResponseObject("error", "Không xác định được người dùng hiện tại", null));
            }
            
            if (!employeeService.canDeactivateEmployee(id, currentEmail)) {
                return ResponseEntity.ok(new ResponseObject("error", "Không thể khóa tài khoản này", null));
            }
            
            employeeService.deactivateEmployee(id);
            return ResponseEntity.ok(new ResponseObject("ok", "Khóa tài khoản thành công", null));
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("error", "Lỗi khi khóa tài khoản: " + e.getMessage(), null));
        }
    }
    
    /**
     * Mở khóa tài khoản employee
     */
    @PostMapping("/{id}/activate")
    public ResponseEntity<ResponseObject> activateEmployee(@PathVariable Long id) {
        try {
            employeeService.activateEmployee(id);
            return ResponseEntity.ok(new ResponseObject("ok", "Mở khóa tài khoản thành công", null));
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("error", "Lỗi khi mở khóa tài khoản: " + e.getMessage(), null));
        }
    }
    
    /**
     * Lấy danh sách employee active
     */
    @GetMapping("/active")
    public ResponseEntity<ResponseObject> getActiveEmployees() {
        try {
            List<EmployeeDTO> activeEmployees = employeeService.getActiveEmployees();
            return ResponseEntity.ok(new ResponseObject("ok", "Lấy danh sách nhân viên active thành công", activeEmployees));
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("error", "Lỗi khi lấy danh sách nhân viên active: " + e.getMessage(), null));
        }
    }
}
