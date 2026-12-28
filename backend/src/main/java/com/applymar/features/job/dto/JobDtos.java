package com.applymar.features.job.dto;
import com.applymar.features.application.enums.JobType; import com.applymar.features.application.enums.WorkMode; import com.applymar.features.job.enums.JobStatus;
import jakarta.validation.constraints.*; import java.math.BigDecimal; import java.time.*;
public class JobDtos {
 public record JobRequest(@NotBlank @Size(max=180) String title,@Size(max=150) String department,@Size(max=100) String category,@Size(max=5000) String description,@Size(max=5000) String responsibilities,@Size(max=5000) String requirements,@Size(max=3000) String benefits,@Size(max=1000) String qualification,Integer experienceMin,Integer experienceMax,JobType jobType,WorkMode workMode,@Size(max=200) String location,BigDecimal salaryMin,BigDecimal salaryMax,@Size(min=3,max=10) String currency,@Min(1) Integer vacancies,LocalDate applicationDeadline,LocalDate expectedJoiningDate) {}
 public record JobResponse(Long id,Long companyId,String companyName,Long createdBy,String title,String department,String category,String description,String responsibilities,String requirements,String benefits,String qualification,Integer experienceMin,Integer experienceMax,JobType jobType,WorkMode workMode,String location,BigDecimal salaryMin,BigDecimal salaryMax,String currency,Integer vacancies,LocalDate applicationDeadline,LocalDate expectedJoiningDate,JobStatus status,Instant publishedAt,Instant createdAt,Instant updatedAt,Long version) {}
 public record StatusRequest(@NotNull JobStatus status) {}
}
