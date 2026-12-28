package com.applymar.features.job.controller;
import com.applymar.common.response.*; import com.applymar.features.job.dto.JobDtos.JobResponse; import com.applymar.features.job.service.JobService;
import org.springframework.data.domain.Page; import org.springframework.web.bind.annotation.*;
import com.applymar.features.application.enums.WorkMode; import com.applymar.features.application.enums.JobType;
@RestController @RequestMapping("/api/public/jobs")
public class PublicJobController {
 private final JobService service; public PublicJobController(JobService service){this.service=service;}
 @GetMapping public ApiResponse<Page<JobResponse>> list(@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="10") int size,@RequestParam(required=false) String search,@RequestParam(required=false) WorkMode workMode,@RequestParam(required=false) JobType jobType,@RequestParam(defaultValue="publishedAt") String sort){return ApiResponse.ok("Published jobs retrieved",service.publicList(page,size,search,workMode,jobType,sort));}
 @GetMapping("/{id}") public ApiResponse<JobResponse> get(@PathVariable Long id){return ApiResponse.ok("Job retrieved",service.publicGet(id));}
}
