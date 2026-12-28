package com.applymar.features.company.dto;
import com.applymar.features.company.enums.CompanyVerificationStatus; import jakarta.validation.constraints.*;
import java.time.Instant;
public class CompanyDtos {
 public record CompanyRequest(@NotBlank @Size(max=200) String name,@Size(max=150) String industry,@Size(max=5000) String description,@Size(max=1000) String website,@Size(max=1000) String logoUrl,@Size(max=50) String companySize,@Size(max=200) String location) {}
 public record CompanyResponse(Long id,String name,String industry,String description,String website,String logoUrl,String companySize,String location,CompanyVerificationStatus verificationStatus,Instant createdAt,Instant updatedAt) {}
}
