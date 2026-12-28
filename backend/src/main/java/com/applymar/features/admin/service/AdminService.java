package com.applymar.features.admin.service;
import com.applymar.common.exception.*; import com.applymar.common.util.SecurityUtils;
import com.applymar.features.admin.dto.AdminDtos.*; import com.applymar.features.audit.entity.AuditLog; import com.applymar.features.audit.repository.AuditLogRepository;
import com.applymar.features.company.entity.Company; import com.applymar.features.company.repository.CompanyRepository;
import com.applymar.features.recruiter.entity.RecruiterProfile; import com.applymar.features.recruiter.repository.RecruiterProfileRepository;
import com.applymar.features.user.dto.UserDtos.UserResponse; import com.applymar.features.user.entity.*; import com.applymar.features.user.enums.*; import com.applymar.features.user.repository.*;
import org.springframework.data.domain.*; import org.springframework.stereotype.Service; import org.springframework.transaction.annotation.Transactional;
import java.time.Instant; import java.util.Set;
import java.util.stream.Collectors;
import com.applymar.features.company.dto.CompanyDtos.CompanyResponse;
import com.applymar.features.notification.service.NotificationService;
import com.applymar.features.notification.enums.NotificationType;
import com.applymar.features.company.repository.CompanyMemberRepository;
@Service
@Transactional(readOnly = true)
public class AdminService {
 private final UserRepository users; private final CompanyRepository companies; private final RecruiterProfileRepository recruiterProfiles; private final AuditLogRepository audit; private final NotificationService notifications; private final CompanyMemberRepository members;
 public AdminService(UserRepository users,CompanyRepository companies,RecruiterProfileRepository recruiterProfiles,AuditLogRepository audit,NotificationService notifications,CompanyMemberRepository members){this.users=users;this.companies=companies;this.recruiterProfiles=recruiterProfiles;this.audit=audit;this.notifications=notifications;this.members=members;}
 private User actor(){Long id=SecurityUtils.currentUserId();if(id==null)throw new UnauthorizedException("Not authenticated");return users.findById(id).orElseThrow(()->new ResourceNotFoundException("Administrator not found"));}
 private void audit(User actor,String action,String type,Long id,String reason){AuditLog log=new AuditLog();log.setActor(actor);log.setAction(action);log.setEntityType(type);log.setEntityId(id);log.setReason(reason);audit.save(log);}
 public Page<UserResponse> users(String search,int page,int size){if(size<1||size>100)throw new BadRequestException("Page size must be between 1 and 100");String term=search==null?"":"%"+search.trim().toLowerCase()+"%";return users.findAll((root,q,cb)->term.isEmpty()?cb.conjunction():cb.or(cb.like(cb.lower(root.get("name")),term),cb.like(cb.lower(root.get("email")),term)),PageRequest.of(page,size,Sort.by(Sort.Direction.DESC,"createdAt"))).map(this::toUser);}
 public UserResponse getUser(Long id){return toUser(users.findById(id).orElseThrow(()->new ResourceNotFoundException("User not found")));}
 @Transactional public UserResponse status(Long id,StatusRequest r){if(r.status()!=AccountStatus.ACTIVE&&r.status()!=AccountStatus.SUSPENDED&&r.status()!=AccountStatus.DISABLED)throw new BadRequestException("Invalid account status");if(r.status()==AccountStatus.SUSPENDED&&r.reason()==null)throw new BadRequestException("Suspension reason is required");User u=users.findById(id).orElseThrow(()->new ResourceNotFoundException("User not found"));u.setAccountStatus(r.status());users.save(u);audit(actor(),"USER_STATUS_CHANGED","USER",id,r.reason());return toUser(u);}
 public Page<UserResponse> recruiters(int page,int size){if(size<1||size>100)throw new BadRequestException("Page size must be between 1 and 100");return users.findAll((root,q,cb)->cb.equal(root.join("roles").get("name"),PlatformRole.RECRUITER),PageRequest.of(page,size,Sort.by(Sort.Direction.DESC,"createdAt"))).map(this::toUser);}
 @Transactional public UserResponse approveRecruiter(Long id,RecruiterApprovalRequest r){
  if(!r.approved()&&(r.reason()==null||r.reason().isBlank()))throw new BadRequestException("Rejection reason is required");
  User u=users.findById(id).orElseThrow(()->new ResourceNotFoundException("User not found"));
  if(u.getRoles().stream().noneMatch(role->role.getName()==PlatformRole.RECRUITER))throw new BadRequestException("This account is not a recruiter");
  User admin=actor();RecruiterProfile p=recruiterProfiles.findByUserId(id).orElseGet(()->{RecruiterProfile n=new RecruiterProfile();n.setUser(u);return n;});
  p.setApprovedBy(admin);p.setApprovedAt(Instant.now());
  if(r.approved()){p.setApprovalStatus(RecruiterApprovalStatus.APPROVED);p.setRejectionReason(null);u.setAccountStatus(AccountStatus.ACTIVE);u.setRecruiterApprovalStatus(RecruiterApprovalStatus.APPROVED);}
  else{p.setApprovalStatus(RecruiterApprovalStatus.REJECTED);p.setRejectionReason(r.reason());u.setAccountStatus(AccountStatus.DISABLED);u.setRecruiterApprovalStatus(RecruiterApprovalStatus.REJECTED);}
  recruiterProfiles.save(p);users.save(u);audit(admin,r.approved()?"RECRUITER_APPROVED":"RECRUITER_REJECTED","USER",id,r.reason());
  notifications.send(u,r.approved()?NotificationType.RECRUITER_APPROVED:NotificationType.RECRUITER_REJECTED,r.approved()?"Recruiter access approved":"Recruiter request reviewed",r.approved()?"Your hiring workspace is ready. Open it to manage your company and job posts.":"Your request was declined. "+r.reason(),"PROFILE",id);
  return toUser(u);
 }
 public Page<CompanyResponse> companies(int page,int size){return companies.findAll(PageRequest.of(page,size,Sort.by(Sort.Direction.DESC,"createdAt"))).map(this::toCompany);}
 @Transactional public CompanyResponse verifyCompany(Long id,CompanyVerificationRequest r){User admin=actor();Company c=companies.findById(id).orElseThrow(()->new ResourceNotFoundException("Company not found"));c.setVerificationStatus(r.status());c.setVerifiedBy(r.status()==com.applymar.features.company.enums.CompanyVerificationStatus.VERIFIED?admin:null);c.setVerifiedAt(r.status()==com.applymar.features.company.enums.CompanyVerificationStatus.VERIFIED?Instant.now():null);companies.save(c);audit(admin,"COMPANY_VERIFICATION_CHANGED","COMPANY",id,r.reason());members.findAll().stream().filter(m->m.isActive()&&m.getCompany().getId().equals(id)).forEach(m->notifications.send(m.getUser(),NotificationType.COMPANY_VERIFIED,"Company verification updated",c.getName()+" verification status: "+r.status()+".","COMPANY",id));return toCompany(c);}
 public Page<AuditResponse> auditLogs(int page,int size){return audit.findAllByOrderByCreatedAtDesc(PageRequest.of(page,size)).map(a -> new AuditResponse(a.getId(),a.getActor()==null?null:new AuditActor(a.getActor().getId(),a.getActor().getName()),a.getAction(),a.getEntityType(),a.getEntityId(),a.getReason(),a.getMetadata(),a.getCreatedAt()));}
 private CompanyResponse toCompany(Company c){return new CompanyResponse(c.getId(),c.getName(),c.getIndustry(),c.getDescription(),c.getWebsite(),c.getLogoUrl(),c.getCompanySize(),c.getLocation(),c.getVerificationStatus(),c.getCreatedAt(),c.getUpdatedAt());}
 private UserResponse toUser(User u){Set<PlatformRole> roles=u.getRoles().stream().map(Role::getName).collect(Collectors.toSet());Set<String> permissions=roles.stream().flatMap(role->switch(role){case CANDIDATE->Set.of("application:manage-own","profile:manage-own","job:discover").stream();case RECRUITER->Set.of("job:manage-company","applicant:review-company","profile:manage-own").stream();case ADMIN->Set.of("platform:administer","user:suspend","recruiter:approve").stream();}).collect(Collectors.toSet());return new UserResponse(u.getId(),u.getName(),u.getEmail(),u.getAvatarUrl(),u.getAuthProvider(),u.isEmailVerified(),u.getPassword()!=null,u.getGoogleId()!=null,u.isEmailRemindersEnabled(),roles,permissions,u.getAccountStatus(),u.getRecruiterApprovalStatus(),u.isProfileCompleted());}
}
