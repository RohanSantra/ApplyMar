package com.applymar.features.company.entity;
import com.applymar.features.company.enums.CompanyMemberPermission; import com.applymar.features.user.entity.User;
import jakarta.persistence.*; import lombok.*; import java.time.Instant;
@Entity @Table(name="company_members",uniqueConstraints=@UniqueConstraint(name="uk_company_member",columnNames={"company_id","user_id"}),indexes=@Index(name="idx_company_member_user",columnList="user_id"))
@Getter @Setter @NoArgsConstructor
public class CompanyMember {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="company_id",nullable=false) private Company company;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="user_id",nullable=false) private User user;
 @Enumerated(EnumType.STRING) @Column(nullable=false,length=30) private CompanyMemberPermission permission=CompanyMemberPermission.MEMBER;
 @Column(nullable=false) private boolean active=true;
 @Column(name="joined_at",nullable=false,updatable=false) private Instant joinedAt=Instant.now();
}
