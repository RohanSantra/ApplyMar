package com.applymar.common.exception;

import com.applymar.common.response.ErrorResponse;
import jakarta.validation.ConstraintViolationException;
import org.springframework.http.*;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestControllerAdvice
public class GlobalExceptionHandler {
    @ExceptionHandler(org.springframework.web.server.ResponseStatusException.class)
    public ResponseEntity<ErrorResponse> responseStatus(org.springframework.web.server.ResponseStatusException ex) {
        return ResponseEntity.status(ex.getStatusCode()).body(new ErrorResponse(false, ex.getReason(), null, Map.of()));
    }
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> validation(MethodArgumentNotValidException ex) {
        Map<String,String> errors=new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(e->errors.put(e.getField(),e.getDefaultMessage()));
        return ResponseEntity.badRequest().body(new ErrorResponse(false,"Validation failed",null,errors));
    }
    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ErrorResponse> constraint(ConstraintViolationException ex) {
        Map<String,String> errors=new LinkedHashMap<>();
        ex.getConstraintViolations().forEach(v->errors.put(v.getPropertyPath().toString(),v.getMessage()));
        return ResponseEntity.badRequest().body(new ErrorResponse(false,"Validation failed",null,errors));
    }
    @ExceptionHandler(BadRequestException.class)
    public ResponseEntity<ErrorResponse> bad(BadRequestException ex) { return ResponseEntity.badRequest().body(new ErrorResponse(false,ex.getMessage(),null,Map.of())); }
    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ErrorResponse> notFound(ResourceNotFoundException ex) { return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ErrorResponse(false,ex.getMessage(),null,Map.of())); }
    @ExceptionHandler(DuplicateResourceException.class)
    public ResponseEntity<ErrorResponse> duplicate(DuplicateResourceException ex) { return ResponseEntity.status(HttpStatus.CONFLICT).body(new ErrorResponse(false,ex.getMessage(),null,Map.of())); }
    @ExceptionHandler(UnauthorizedException.class)
    public ResponseEntity<ErrorResponse> unauthorized(UnauthorizedException ex) { return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new ErrorResponse(false,ex.getMessage(),null,Map.of())); }
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponse> denied(AccessDeniedException ex) { return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new ErrorResponse(false,"Forbidden",null,Map.of())); }
    @ExceptionHandler({org.springframework.web.servlet.resource.NoResourceFoundException.class,
            org.springframework.web.servlet.NoHandlerFoundException.class})
    public ResponseEntity<ErrorResponse> noResource(Exception ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ErrorResponse(false, "Resource not found", null, Map.of()));
    }
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> unexpected(Exception ex) { return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(new ErrorResponse(false,"Unexpected server error",null,Map.of())); }
}
