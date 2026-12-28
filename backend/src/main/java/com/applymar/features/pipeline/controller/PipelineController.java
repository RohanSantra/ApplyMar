package com.applymar.features.pipeline.controller;
import com.applymar.common.response.ApiResponse; import com.applymar.features.application.dto.ApplicationDtos.PipelineResponse; import com.applymar.features.application.service.ApplicationService; import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/api/pipeline")
public class PipelineController {private final ApplicationService service;public PipelineController(ApplicationService service){this.service=service;}@GetMapping public ApiResponse<PipelineResponse> get(){return ApiResponse.ok("Pipeline retrieved",service.pipeline());}}
