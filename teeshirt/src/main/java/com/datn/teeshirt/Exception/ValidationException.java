package com.datn.teeshirt.Exception;

import java.util.Map;
import java.util.HashMap;

/**
 * Custom exception cho các lỗi validation
 */
public class ValidationException extends RuntimeException {
    
    private Map<String, String> fieldErrors;
    
    public ValidationException(String message) {
        super(message);
        this.fieldErrors = new HashMap<>();
    }
    
    public ValidationException(String message, Map<String, String> fieldErrors) {
        super(message);
        this.fieldErrors = fieldErrors != null ? fieldErrors : new HashMap<>();
    }
    
    public ValidationException(String field, String message) {
        super(message);
        this.fieldErrors = new HashMap<>();
        this.fieldErrors.put(field, message);
    }
    
    public Map<String, String> getFieldErrors() {
        return fieldErrors;
    }
    
    public void addFieldError(String field, String message) {
        this.fieldErrors.put(field, message);
    }
    
    public boolean hasFieldErrors() {
        return !fieldErrors.isEmpty();
    }
}
