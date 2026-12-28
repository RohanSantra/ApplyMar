package com.applymar.features.company.service;
import com.applymar.common.exception.*; import com.applymar.common.util.SecurityUtils;
import com.applymar.features.company.dto.CompanyDtos.*; import com.applymar.features.company.entity.*; import com.applymar.features.company.enums.*; import com.applymar.features.company.repository.*;
import com.applymar.features.user.entity.User; import com.applymar.features.user.enums.*; import com.applymar.features.user.repository.UserRepository;
import org.springframework.stereotype.Service; import org.springframework.transaction.annotation.Transactional;
@Service
@Transactional(readOnly = true)
public class CompanyService {
 private final CompanyRepository companies; private final CompanyMemberRepository members; private final UserRepository users;
 public CompanyService(CompanyRepository companies,CompanyMemberRepository members,UserRepository users){this.companies=companies;this.members=members;this.users=users;}
 private User current(){Long id=SecurityUtils.currentUserId();if(id==null)throw new UnauthorizedException("Not authenticated");return users.findById(id).orElseThrow(()->new ResourceNotFoundException("User not found"));}
 private void recruiterEligible(User u){if(u.getAccountStatus()!=AccountStatus.ACTIVE||u.getRecruiterApprovalStatus()!=RecruiterApprovalStatus.APPROVED)throw new UnauthorizedException("Approved active recruiter required");}
 public CompanyResponse get(){User u=current();recruiterEligible(u);var m=members.findAll().stream().filter(x->x.isActive()&&x.getUser().getId().equals(u.getId())).findFirst().orElseThrow(()->new ResourceNotFoundException("Company membership not found"));return toResponse(m.getCompany());}
 @Transactional public CompanyResponse create(CompanyRequest r){User u=current();recruiterEligible(u);boolean hasMembership=members.findAll().stream().anyMatch(m->m.isActive()&&m.getUser().getId().equals(u.getId()));if(hasMembership)throw new DuplicateResourceException("Recruiter already belongs to a company");Company c=new Company();apply(c,r);c=companies.save(c);CompanyMember m=new CompanyMember();m.setCompany(c);m.setUser(u);m.setPermission(CompanyMemberPermission.OWNER);m.setActive(true);members.save(m);return toResponse(c);}
 @Transactional public CompanyResponse update(CompanyRequest r){User u=current();recruiterEligible(u);var m=members.findAll().stream().filter(x->x.isActive()&&x.getUser().getId().equals(u.getId())).findFirst().orElseThrow(()->new ResourceNotFoundException("Company membership not found"));if(m.getPermission()==CompanyMemberPermission.MEMBER)throw new UnauthorizedException("Company profile update permission required");Company c=m.getCompany();apply(c,r);return toResponse(companies.save(c));}
 private void apply(Company c,CompanyRequest r){c.setName(r.name().trim());c.setIndustry(r.industry());c.setDescription(r.description());c.setWebsite(r.website());c.setLogoUrl(r.logoUrl());c.setCompanySize(r.companySize());c.setLocation(r.location());}
 private CompanyResponse toResponse(Company c){return new CompanyResponse(c.getId(),c.getName(),c.getIndustry(),c.getDescription(),c.getWebsite(),c.getLogoUrl(),c.getCompanySize(),c.getLocation(),c.getVerificationStatus(),c.getCreatedAt(),c.getUpdatedAt());}
}
