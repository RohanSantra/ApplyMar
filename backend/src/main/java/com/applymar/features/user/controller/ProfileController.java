package com.applymar.features.user.controller;
import com.applymar.common.response.ApiResponse; import com.applymar.features.user.dto.UserDtos.*; import com.applymar.features.user.service.UserProfileService; import jakarta.validation.Valid; import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/api/profile")
public class ProfileController {
 private final UserProfileService service; public ProfileController(UserProfileService service){this.service=service;}
 @GetMapping public ApiResponse<ProfileResponse> get(){return ApiResponse.ok("Profile retrieved",service.get());}
 @PutMapping public ApiResponse<ProfileResponse> update(@Valid @RequestBody ProfileUpdateRequest r){return ApiResponse.ok("Profile updated",service.update(r));}
 @PatchMapping("/password") public ApiResponse<Void> password(@Valid @RequestBody PasswordUpdateRequest r){service.password(r);return ApiResponse.ok("Password changed",null);}
 @PatchMapping("/preferences") public ApiResponse<ProfileResponse> preferences(@Valid @RequestBody PreferencesUpdateRequest r){return ApiResponse.ok("Preferences updated",service.preferences(r));}
}
