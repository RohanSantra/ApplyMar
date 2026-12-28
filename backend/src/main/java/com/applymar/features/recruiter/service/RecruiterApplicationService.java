package com.applymar.features.recruiter.service;
import com.applymar.common.exception.*; import com.applymar.common.util.SecurityUtils;
import com.applymar.features.application.dto.ApplicationDtos.*; import com.applymar.features.application.entity.*; import com.applymar.features.application.enums.ApplicationStatus; import com.applymar.features.application.mapper.ApplicationMapper; import com.applymar.features.application.repository.*;
import com.applymar.features.company.repository.CompanyMemberRepository;
import com.applymar.features.user.entity.User; import com.applymar.features.user.enums.*; import com.applymar.features.user.repository.UserRepository;
import org.springframework.data.domain.*; import org.springframework.stereotype.Service; import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.util.List;
import com.applymar.features.notification.service.NotificationService;
import com.applymar.features.notification.enums.NotificationType;
import com.applymar.features.job.repository.JobRepository;
@Service
@Transactional(readOnly = true)
public class RecruiterApplicationService {
 private final ApplicationRepository applications; private final ApplicationStatusHistoryRepository history; private final CompanyMemberRepository members; private final UserRepository users; private final ApplicationMapper mapper; private final NotificationService notifications; private final JobRepository jobs;
 public RecruiterApplicationService(ApplicationRepository applications,ApplicationStatusHistoryRepository history,CompanyMemberRepository members,UserRepository users,ApplicationMapper mapper,NotificationService notifications,JobRepository jobs){this.applications=applications;this.history=history;this.members=members;this.users=users;this.mapper=mapper;this.notifications=notifications;this.jobs=jobs;}
 private User current(){Long id=SecurityUtils.currentUserId();if(id==null)throw new UnauthorizedException("Not authenticated");User u=users.findById(id).orElseThrow(()->new ResourceNotFoundException("User not found"));if(u.getAccountStatus()!=AccountStatus.ACTIVE||u.getRecruiterApprovalStatus()!=RecruiterApprovalStatus.APPROVED)throw new UnauthorizedException("Approved active recruiter required");return u;}
 private Application ownedCompanyApplication(Long id,User u){var a=applications.findById(id).orElseThrow(()->new ResourceNotFoundException("Application not found"));if(a.getApplicationSource()!=com.applymar.features.application.enums.ApplicationSource.INTERNAL||a.getCompany()==null)throw new BadRequestException("External applications cannot be managed by recruiters");boolean member=members.findAll().stream().anyMatch(m->m.isActive()&&m.getUser().getId().equals(u.getId())&&m.getCompany().getId().equals(a.getCompany().getId()));if(!member)throw new UnauthorizedException("Application belongs to another company");return a;}
 public Page<ApplicationListItem> applicants(Long jobId,int page,int size){
  User u=current();if(size<1||size>100)throw new BadRequestException("Page size must be between 1 and 100");
  var job=jobs.findById(jobId).orElseThrow(()->new ResourceNotFoundException("Job not found"));
  if(members.findByCompanyIdAndUserIdAndActiveTrue(job.getCompany().getId(),u.getId()).isEmpty())throw new UnauthorizedException("Job belongs to another company");
  return applications.findAll((root,q,cb)->cb.and(cb.equal(root.get("job").get("id"),jobId),cb.equal(root.get("company").get("id"),job.getCompany().getId()),cb.equal(root.get("applicationSource"),com.applymar.features.application.enums.ApplicationSource.INTERNAL)),PageRequest.of(page,size,Sort.by(Sort.Direction.DESC,"createdAt"))).map(mapper::toListItem);
 }
 public ApplicationResponse get(Long id){return mapper.toResponse(ownedCompanyApplication(id,current()));}
 @Transactional public ApplicationResponse status(Long id,StatusRequest r){User u=current();Application a=ownedCompanyApplication(id,u);if(r.status()==a.getStatus())return mapper.toResponse(a);ApplicationStatus previous=a.getStatus();a.setStatus(r.status());a.setStatusUpdatedAt(Instant.now());ApplicationStatusHistory h=new ApplicationStatusHistory();h.setApplication(a);h.setPreviousStatus(previous);h.setNewStatus(r.status());h.setNotes(r.notes());history.save(h);NotificationType type=switch(r.status()){case SHORTLISTED->NotificationType.APPLICATION_SHORTLISTED;case SELECTED->NotificationType.APPLICATION_SELECTED;case REJECTED->NotificationType.APPLICATION_REJECTED;default->NotificationType.SYSTEM_ANNOUNCEMENT;};notifications.send(a.getUser(),type,"Application update",a.getCompanyName()+" moved your "+a.getJobTitle()+" application to "+r.status().name().toLowerCase()+".","APPLICATION",a.getId());return mapper.toResponse(applications.save(a));}
 public Page<ApplicationListItem> pipeline(Long jobId,int page,int size){return applicants(jobId,page,size);}
}
