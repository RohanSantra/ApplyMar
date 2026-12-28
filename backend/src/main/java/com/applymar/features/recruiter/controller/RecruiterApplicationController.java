package com.applymar.features.recruiter.controller;
import com.applymar.common.response.*; import com.applymar.features.application.dto.ApplicationDtos.*; import com.applymar.features.recruiter.service.RecruiterApplicationService;
import jakarta.validation.Valid; import org.springframework.data.domain.Page; import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/api/recruiter")
public class RecruiterApplicationController {
 private final RecruiterApplicationService service; public RecruiterApplicationController(RecruiterApplicationService service){this.service=service;}
 @GetMapping("/jobs/{jobId}/applicants") public ApiResponse<Page<ApplicationListItem>> applicants(@PathVariable Long jobId,@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="10") int size){return ApiResponse.ok("Applicants retrieved",service.applicants(jobId,page,size));}
 @GetMapping("/applications/{id}") public ApiResponse<ApplicationResponse> get(@PathVariable Long id){return ApiResponse.ok("Application retrieved",service.get(id));}
 @PatchMapping("/applications/{id}/status") public ApiResponse<ApplicationResponse> status(@PathVariable Long id,@Valid @RequestBody StatusRequest r){return ApiResponse.ok("Application status updated",service.status(id,r));}
 @GetMapping("/jobs/{jobId}/pipeline") public ApiResponse<Page<ApplicationListItem>> pipeline(@PathVariable Long jobId,@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="10") int size){return ApiResponse.ok("Recruitment pipeline retrieved",service.pipeline(jobId,page,size));}
}
