package com.applymar.features.company.controller;
import com.applymar.common.response.ApiResponse; import com.applymar.features.company.dto.CompanyDtos.*; import com.applymar.features.company.service.CompanyService;
import jakarta.validation.Valid; import org.springframework.http.*; import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/api/recruiter/company")
public class RecruiterCompanyController {
 private final CompanyService service; public RecruiterCompanyController(CompanyService service){this.service=service;}
 @GetMapping public ApiResponse<CompanyResponse> get(){return ApiResponse.ok("Company retrieved",service.get());}
 @PostMapping public ResponseEntity<ApiResponse<CompanyResponse>> create(@Valid @RequestBody CompanyRequest r){return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Company created",service.create(r)));}
 @PutMapping public ApiResponse<CompanyResponse> update(@Valid @RequestBody CompanyRequest r){return ApiResponse.ok("Company updated",service.update(r));}
}
