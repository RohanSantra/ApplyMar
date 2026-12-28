package com.applymar.features.dashboard.controller;
import com.applymar.common.response.ApiResponse; import com.applymar.features.dashboard.dto.DashboardDtos.DashboardResponse; import com.applymar.features.dashboard.service.DashboardService; import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/api/dashboard")
public class DashboardController {private final DashboardService service;public DashboardController(DashboardService service){this.service=service;}@GetMapping public ApiResponse<DashboardResponse> get(){return ApiResponse.ok("Dashboard retrieved",service.get());}}
