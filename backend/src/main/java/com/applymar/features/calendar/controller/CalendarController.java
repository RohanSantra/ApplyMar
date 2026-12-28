package com.applymar.features.calendar.controller;
import com.applymar.common.response.ApiResponse; import com.applymar.features.calendar.dto.CalendarDtos.CalendarEvent; import com.applymar.features.calendar.service.CalendarService; import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/api/calendar")
public class CalendarController {private final CalendarService service;public CalendarController(CalendarService service){this.service=service;}@GetMapping public ApiResponse<java.util.List<CalendarEvent>> month(@RequestParam String month){return ApiResponse.ok("Calendar retrieved",service.month(month));}}
