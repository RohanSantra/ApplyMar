package com.applymar.features.company.repository;
import com.applymar.features.company.entity.Company; import org.springframework.data.jpa.repository.JpaRepository;
public interface CompanyRepository extends JpaRepository<Company,Long> {}
