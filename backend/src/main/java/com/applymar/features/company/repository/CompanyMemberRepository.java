package com.applymar.features.company.repository;
import com.applymar.features.company.entity.CompanyMember; import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
public interface CompanyMemberRepository extends JpaRepository<CompanyMember,Long> {
 Optional<CompanyMember> findByCompanyIdAndUserIdAndActiveTrue(Long companyId,Long userId);
}
