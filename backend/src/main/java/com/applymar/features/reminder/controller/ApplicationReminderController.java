package com.applymar.features.reminder.controller;
import com.applymar.common.response.*; import com.applymar.features.reminder.dto.ReminderDtos.*; import com.applymar.features.reminder.service.ReminderService; import jakarta.validation.Valid; import org.springframework.http.*; import org.springframework.web.bind.annotation.*;
@RestController
public class ApplicationReminderController {private final ReminderService service;public ApplicationReminderController(ReminderService service){this.service=service;}@PostMapping("/api/applications/{id}/reminders") public ResponseEntity<ApiResponse<ReminderResponse>> create(@PathVariable Long id,@Valid @RequestBody CreateRequest r){return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Reminder created",service.create(id,r)));}}
