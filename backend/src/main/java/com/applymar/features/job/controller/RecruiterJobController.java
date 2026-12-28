package com.applymar.features.job.controller;
import com.applymar.common.response.*; import com.applymar.features.job.dto.JobDtos.*; import com.applymar.features.job.service.JobService;
import jakarta.validation.Valid; import org.springframework.data.domain.Page; import org.springframework.http.*; import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/api/recruiter/jobs")
public class RecruiterJobController {
 private final JobService service; public RecruiterJobController(JobService service){this.service=service;}
 @GetMapping public ApiResponse<Page<JobResponse>> list(@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="10") int size){return ApiResponse.ok("Jobs retrieved",service.listMine(page,size));}
 @PostMapping public ResponseEntity<ApiResponse<JobResponse>> create(@Valid @RequestBody JobRequest r){return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Job draft created",service.create(r)));}
 @GetMapping("/{id}") public ApiResponse<JobResponse> get(@PathVariable Long id){return ApiResponse.ok("Job retrieved",service.getMine(id));}
 @PutMapping("/{id}") public ApiResponse<JobResponse> update(@PathVariable Long id,@Valid @RequestBody JobRequest r){return ApiResponse.ok("Job updated",service.update(id,r));}
 @PatchMapping("/{id}/status") public ApiResponse<JobResponse> status(@PathVariable Long id,@Valid @RequestBody StatusRequest r){return ApiResponse.ok("Job status updated",service.status(id,r));}
}
