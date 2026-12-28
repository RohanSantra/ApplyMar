package com.applymar.features.auth.controller;

import com.applymar.common.response.ApiResponse;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class HealthController {
    @GetMapping("/health")
    public ApiResponse<Map<String,String>> health() { return ApiResponse.ok("ApplyMar backend is healthy",Map.of("status","UP","service","ApplyMar")); }
}
