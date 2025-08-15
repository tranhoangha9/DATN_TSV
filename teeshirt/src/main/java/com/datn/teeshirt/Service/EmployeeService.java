package com.datn.teeshirt.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import com.datn.teeshirt.DTO.EmployeeDTO;
import com.datn.teeshirt.Entity.Employee;
import com.datn.teeshirt.Repository.EmployeeRepository;

import jakarta.persistence.criteria.Predicate;
import jakarta.transaction.Transactional;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;

@Service
public class EmployeeService {
    @Autowired
    private EmployeeRepository employeeRepository;

    public Optional<Employee> findByEmail(String email) {
        return employeeRepository.findByEmail(email);
    }
    
    /**
     * Tìm employee theo email và chỉ trả về nếu còn active
     */
    public Optional<Employee> findActiveEmployeeByEmail(String email) {
        return employeeRepository.findByEmailAndStatusActive(email);
    }
    
    /**
     * Kiểm tra xem tài khoản có còn active không
     */
    public boolean isEmployeeActive(String email) {
        return employeeRepository.findByEmailAndStatusActive(email).isPresent();
    }
    
    /**
     * Lấy danh sách employee active
     */
    public List<EmployeeDTO> getActiveEmployees() {
        return employeeRepository.findByStatus("active").stream()
                .map(EmployeeDTO::fromEntity)
                .collect(Collectors.toList());
    }

    
    public List<EmployeeDTO> getAllEmployees() {
        return employeeRepository.findAll().stream()
                .map(EmployeeDTO::fromEntity)
                .collect(Collectors.toList());
    }

    
    public EmployeeDTO getEmployeeById(Long id) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Employee not found with id: " + id));
        return EmployeeDTO.fromEntity(employee);
    }

    
    @Transactional
    public EmployeeDTO createEmployee(EmployeeDTO employeeDTO) {
        validateEmployee(employeeDTO);
        Employee employee = employeeDTO.toEntity();
        Employee savedEmployee = employeeRepository.save(employee);
        return EmployeeDTO.fromEntity(savedEmployee);
    }

    
    @Transactional
    public EmployeeDTO updateEmployee(Long id, EmployeeDTO employeeDTO) {
        Employee existingEmployee = employeeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Employee not found with id: " + id));

        
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String currentEmail = null;
        if (authentication != null && authentication.getPrincipal() instanceof UserDetails) {
            currentEmail = ((UserDetails) authentication.getPrincipal()).getUsername();
        }
        if (currentEmail == null) {
            throw new RuntimeException("Không xác định được người dùng hiện tại");
        }
        Employee currentUser = employeeRepository.findByEmail(currentEmail)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy thông tin người dùng hiện tại"));

        
        if (existingEmployee.getRole() == true && !existingEmployee.getEmployeeId().equals(currentUser.getEmployeeId())) {
            throw new RuntimeException("Không thể cập nhật thông tin của quản lý khác!");
        }
        
        if (existingEmployee.getRole() == true && employeeDTO.getRole() == false) {
            throw new RuntimeException("Không thể hạ quyền quản lý xuống nhân viên!");
        }
        
        if (existingEmployee.getEmployeeId().equals(currentUser.getEmployeeId()) && existingEmployee.getRole() == true && employeeDTO.getRole() == false) {
            throw new RuntimeException("Không thể tự hạ quyền của chính mình!");
        }

        validateEmployee(employeeDTO, id);
        Employee employee = employeeDTO.toEntity();
        employee.setEmployeeId(id);
        Employee updatedEmployee = employeeRepository.save(employee);
        return EmployeeDTO.fromEntity(updatedEmployee);
    }

    
    @Transactional
    public void setEmployeeInactive(Long id) {
        Employee employee = employeeRepository.findById(id).orElseThrow();
        employee.setStatus("inactive");
        employeeRepository.save(employee);
    }
    
    /**
     * Khóa tài khoản employee
     */
    @Transactional
    public void deactivateEmployee(Long id) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy employee với id: " + id));
        employee.setStatus("inactive");
        employeeRepository.save(employee);
    }
    
    /**
     * Mở khóa tài khoản employee
     */
    @Transactional
    public void activateEmployee(Long id) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy employee với id: " + id));
        employee.setStatus("active");
        employeeRepository.save(employee);
    }
    
    /**
     * Kiểm tra xem có thể khóa tài khoản không (không cho phép khóa chính mình)
     */
    public boolean canDeactivateEmployee(Long employeeId, String currentUserEmail) {
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy employee với id: " + employeeId));
        
        // Không cho phép khóa chính mình
        if (employee.getEmail().equals(currentUserEmail)) {
            return false;
        }
        
        // Không cho phép khóa quản lý khác
        if (employee.getRole() == true) {
            return false;
        }
        
        // Validate tuổi nhân viên phải trên 18 tuổi
        if (employee.getBirthday() != null) {
            LocalDate today = LocalDate.now();
            int age = today.getYear() - employee.getBirthday().getYear();
            if (employee.getBirthday().plusYears(age).isAfter(today)) {
                age--;
            }
            if (age < 18) {
                throw new IllegalArgumentException("Nhân viên phải từ 18 tuổi trở lên");
            }
        } else {
            throw new IllegalArgumentException("Vui lòng nhập ngày sinh");
        }
        return true;
    }

    
    public List<EmployeeDTO> searchEmployees(String searchTerm) {
        return employeeRepository.searchEmployees(searchTerm).stream()
                .map(EmployeeDTO::fromEntity)
                .collect(Collectors.toList());
    }

    
    public List<EmployeeDTO> filterByStatus(String status) {
        return employeeRepository.findByStatus(status).stream()
                .map(EmployeeDTO::fromEntity)
                .collect(Collectors.toList());
    }

    
    public List<EmployeeDTO> filterByBirthdayRange(LocalDate startDate, LocalDate endDate) {
        return employeeRepository.findByBirthdayBetween(startDate, endDate).stream()
                .map(EmployeeDTO::fromEntity)
                .collect(Collectors.toList());
    }

    
    public Page<EmployeeDTO> searchEmployees(String searchTerm, String status, LocalDate startDate, LocalDate endDate, Pageable pageable) {
        Specification<Employee> spec = (root, query, cb) -> {
            Predicate predicate = cb.conjunction();
            if (searchTerm != null && !searchTerm.isEmpty()) {
                Predicate namePredicate = cb.like(cb.lower(root.get("fullName")), "%" + searchTerm.toLowerCase() + "%");
                Predicate phonePredicate = cb.like(root.get("phoneNumber"), "%" + searchTerm + "%");
                Predicate cccdPredicate = cb.like(root.get("citizenId"), "%" + searchTerm + "%");
                predicate = cb.and(predicate, cb.or(namePredicate, phonePredicate, cccdPredicate));
            }
            if (status != null && !status.isEmpty()) {
                predicate = cb.and(predicate, cb.equal(root.get("status"), status));
            }
            if (startDate != null) {
                predicate = cb.and(predicate, cb.greaterThanOrEqualTo(root.get("birthday"), startDate));
            }
            if (endDate != null) {
                predicate = cb.and(predicate, cb.lessThanOrEqualTo(root.get("birthday"), endDate));
            }
            return predicate;
        };
        return employeeRepository.findAll(spec, pageable).map(EmployeeDTO::fromEntity);
    }

    
    private void validateEmployee(EmployeeDTO employeeDTO, Long... id) {
        if (employeeDTO.getFullName() == null || employeeDTO.getFullName().trim().isEmpty()) {
            throw new IllegalArgumentException("Họ tên không được để trống");
        }
        if (employeeDTO.getEmail() == null || !employeeDTO.getEmail().matches("^\\S+@\\S+\\.\\S+$")) {
            throw new IllegalArgumentException("Email không hợp lệ");
        }
        if (employeeDTO.getPassword() == null || employeeDTO.getPassword().length() < 3 || employeeDTO.getPassword().length() > 20) {
            throw new IllegalArgumentException("Mật khẩu phải từ 3 đến 20 ký tự");
        }
        if (employeeDTO.getPhoneNumber() != null && !employeeDTO.getPhoneNumber().isEmpty() && !employeeDTO.getPhoneNumber().matches("^\\d{10}$")) {
            throw new IllegalArgumentException("Số điện thoại phải đúng 10 số");
        }
        if (employeeDTO.getCitizenId() != null && !employeeDTO.getCitizenId().isEmpty() && !employeeDTO.getCitizenId().matches("^\\d{12}$")) {
            throw new IllegalArgumentException("CCCD phải đúng 12 số");
        }
        if (employeeDTO.getCitizenId() != null && !employeeDTO.getCitizenId().isEmpty()) {
            Employee existingByCitizenId = employeeRepository.findByCitizenId(employeeDTO.getCitizenId());
            if (existingByCitizenId != null && (id.length == 0 || !existingByCitizenId.getEmployeeId().equals(id[0]))) {
                throw new IllegalArgumentException("CCCD đã tồn tại");
            }
        }
        if (employeeDTO.getEmail() != null) {
            Optional<Employee> existingByEmail = employeeRepository.findByEmail(employeeDTO.getEmail());
            if (existingByEmail.isPresent() && (id.length == 0 || !existingByEmail.get().getEmployeeId().equals(id[0]))) {
                throw new IllegalArgumentException("Email đã tồn tại");
            }
        }
        if (employeeDTO.getPhoneNumber() != null && !employeeDTO.getPhoneNumber().isEmpty()) {
            Employee existingByPhone = employeeRepository.findByPhoneNumber(employeeDTO.getPhoneNumber());
            if (existingByPhone != null && (id.length == 0 || !existingByPhone.getEmployeeId().equals(id[0]))) {
                throw new IllegalArgumentException("Số điện thoại đã tồn tại");
            }
        }
    }

}