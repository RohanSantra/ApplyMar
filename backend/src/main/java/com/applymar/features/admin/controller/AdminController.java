package com.applymar.features.admin.controller;
import com.applymar.common.response.ApiResponse; import com.applymar.features.admin.dto.AdminDtos.*; import com.applymar.features.admin.service.AdminService;
import com.applymar.features.company.dto.CompanyDtos.CompanyResponse; import com.applymar.features.user.dto.UserDtos.UserResponse;
import jakarta.validation.Valid; import org.springframework.data.domain.Page; import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/api/admin")
public class AdminController {
 private final AdminService service; public AdminController(AdminService service){this.service=service;}
 @GetMapping("/users") public ApiResponse<Page<UserResponse>> users(@RequestParam(required=false) String search,@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size){return ApiResponse.ok("Users retrieved",service.users(search,page,size));}
 @GetMapping("/users/{id}") public ApiResponse<UserResponse> getUser(@PathVariable Long id){return ApiResponse.ok("User retrieved",service.getUser(id));}
 @PatchMapping("/users/{id}/status") public ApiResponse<UserResponse> status(@PathVariable Long id,@Valid @RequestBody StatusRequest r){return ApiResponse.ok("Account status updated",service.status(id,r));}
 @GetMapping("/recruiters") public ApiResponse<Page<UserResponse>> recruiters(@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size){return ApiResponse.ok("Recruiters retrieved",service.recruiters(page,size));}
 @PatchMapping("/recruiters/{id}/approval") public ApiResponse<UserResponse> approval(@PathVariable Long id,@Valid @RequestBody RecruiterApprovalRequest r){return ApiResponse.ok("Recruiter approval updated",service.approveRecruiter(id,r));}
 @GetMapping("/companies") public ApiResponse<Page<CompanyResponse>> companies(@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size){return ApiResponse.ok("Companies retrieved",service.companies(page,size));}
 @PatchMapping("/companies/{id}/verification") public ApiResponse<CompanyResponse> verification(@PathVariable Long id,@Valid @RequestBody CompanyVerificationRequest r){return ApiResponse.ok("Company verification updated",service.verifyCompany(id,r));}
 @GetMapping("/audit-logs") public ApiResponse<Page<AuditResponse>> auditLogs(@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size){return ApiResponse.ok("Audit logs retrieved",service.auditLogs(page,size));}
}
