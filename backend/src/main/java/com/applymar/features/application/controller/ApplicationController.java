package com.applymar.features.application.controller;

import com.applymar.common.response.*; import com.applymar.features.application.dto.ApplicationDtos.*; import com.applymar.features.application.enums.*; import com.applymar.features.application.service.ApplicationService; import jakarta.validation.Valid; import org.springframework.http.*; import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/applications")
public class ApplicationController {
 private final ApplicationService service; public ApplicationController(ApplicationService service){this.service=service;}
 @GetMapping public ApiResponse<PaginatedResponse<ApplicationListItem>> list(@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="10") int size,@RequestParam(required=false) String search,@RequestParam(required=false) ApplicationStatus status,@RequestParam(required=false) JobType jobType,@RequestParam(required=false) WorkMode workMode,@RequestParam(required=false) Priority priority,@RequestParam(required=false) Boolean favourite,@RequestParam(required=false) Boolean archived,@RequestParam(defaultValue="createdAt") String sort,@RequestParam(defaultValue="desc") String direction){return ApiResponse.ok("Applications retrieved",service.list(page,size,search,status,jobType,workMode,priority,favourite,archived,sort,direction));}
 @PostMapping public ResponseEntity<ApiResponse<ApplicationResponse>> create(@Valid @RequestBody CreateRequest r){return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Application created",service.create(r)));}
 @GetMapping("/{id}") public ApiResponse<ApplicationResponse> get(@PathVariable Long id){return ApiResponse.ok("Application retrieved",service.get(id));}
 @PutMapping("/{id}") public ApiResponse<ApplicationResponse> update(@PathVariable Long id,@Valid @RequestBody UpdateRequest r){return ApiResponse.ok("Application updated",service.update(id,r));}
 @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id){service.delete(id);return ResponseEntity.noContent().build();}
 @PatchMapping("/{id}/status") public ApiResponse<ApplicationResponse> status(@PathVariable Long id,@Valid @RequestBody StatusRequest r){return ApiResponse.ok("Status updated",service.status(id,r));}
 @PatchMapping("/{id}/favourite") public ApiResponse<ApplicationResponse> favourite(@PathVariable Long id,@RequestBody BooleanRequest r){return ApiResponse.ok("Favourite updated",service.favourite(id,r));}
 @PatchMapping("/{id}/archive") public ApiResponse<ApplicationResponse> archive(@PathVariable Long id,@RequestBody BooleanRequest r){return ApiResponse.ok("Archive state updated",service.archive(id,r));}
 @PostMapping("/{id}/duplicate") public ResponseEntity<ApiResponse<ApplicationResponse>> duplicate(@PathVariable Long id){return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Application duplicated",service.duplicate(id)));}
 @GetMapping("/{id}/history") public ApiResponse<java.util.List<HistoryResponse>> history(@PathVariable Long id){return ApiResponse.ok("Application history retrieved",service.history(id));}
}
