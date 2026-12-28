package com.applymar.features.company.entity;
import com.applymar.features.company.enums.CompanyVerificationStatus; import com.applymar.features.user.entity.User;
import jakarta.persistence.*; import lombok.*; import java.time.Instant;
@Entity @Table(name="companies",indexes={@Index(name="idx_company_name",columnList="name"),@Index(name="idx_company_verification",columnList="verification_status")})
@Getter @Setter @NoArgsConstructor
public class Company {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @Column(nullable=false,length=200) private String name;
 @Column(length=150) private String industry;
 @Column(length=5000) private String description;
 @Column(length=1000) private String website;
 @Column(name="logo_url",length=1000) private String logoUrl;
 @Column(name="company_size",length=50) private String companySize;
 @Column(length=200) private String location;
 @Enumerated(EnumType.STRING) @Column(name="verification_status",nullable=false,length=30) private CompanyVerificationStatus verificationStatus=CompanyVerificationStatus.PENDING;
 @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="verified_by") private User verifiedBy;
 @Column(name="verified_at") private Instant verifiedAt;
 @Column(name="created_at",nullable=false,updatable=false) private Instant createdAt=Instant.now();
 @Column(name="updated_at",nullable=false) private Instant updatedAt=Instant.now();
 @PreUpdate void touched(){updatedAt=Instant.now();}
}
