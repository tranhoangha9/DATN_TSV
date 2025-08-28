package com.datn.teeshirt.Controller.Admin;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;

import com.datn.teeshirt.Controller.ResponseObject;
import com.datn.teeshirt.DTO.CategoryDTO;
import com.datn.teeshirt.Service.CategoryService;
import com.datn.teeshirt.Utils.SecurityUtils;

@Controller
@RequestMapping("/admin/product/category")
public class AdminCategoryController {
    @Autowired
    private CategoryService categoryService;

    @GetMapping
    public String listCategories(
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "page", defaultValue = "0") int page,
            Model model) {
        
        if (!SecurityUtils.isAdmin()) {
            return "redirect:/admin/order/counter-sale";
        }
        
        Page<CategoryDTO> categories = categoryService.searchCategories(search, page, 10);
        model.addAttribute("categories", categories);
        model.addAttribute("search", search);
        model.addAttribute("currentPage", page);
        model.addAttribute("totalPages", categories.getTotalPages());
        model.addAttribute("totalItems", categories.getTotalElements());
        
        return "admin/product/category-management";
    }

    @PostMapping("/add")
    public ResponseEntity<ResponseObject> addCategory(@RequestBody CategoryDTO categoryDTO) {
        try {
            categoryService.addCategory(categoryDTO);
            return ResponseEntity.ok(new ResponseObject("ok", "Thêm danh mục thành công!", null));
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("error", "Lỗi: " + e.getMessage(), e.getMessage()));
        }
    }

    @PutMapping("/update")
    public ResponseEntity<ResponseObject> editCategory(@RequestBody CategoryDTO categoryDTO) {
        try {
            categoryService.updateCategory(categoryDTO);
            return ResponseEntity.ok(new ResponseObject("ok", "Cập nhật danh mục thành công!", null));
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("error", "Lỗi: " + e.getMessage(), e.getMessage()));
        }
    }

    @DeleteMapping("/delete/{id}")
    public ResponseEntity<ResponseObject> deleteCategory(@PathVariable("id") Long categoryId) {
        try {
            categoryService.deleteCategory(categoryId);
            return ResponseEntity.ok(new ResponseObject("ok", "Xóa danh mục thành công!", null));
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("error", "Lỗi: " + e.getMessage(), e.getMessage()));
        }
    }


}