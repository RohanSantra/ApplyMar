-- ApplyMar 2.0 recruitment platform migration
-- Additions are non-destructive. Existing tracker records remain unchanged.

ALTER TABLE users
  ADD COLUMN account_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN recruiter_approval_status VARCHAR(30) NULL,
  ADD COLUMN profile_completed BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS roles (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(30) NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT IGNORE INTO roles(name) VALUES ('CANDIDATE'), ('RECRUITER'), ('ADMIN');

CREATE TABLE IF NOT EXISTS user_roles (
  user_id BIGINT NOT NULL,
  role_id BIGINT NOT NULL,
  assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, role_id),
  CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) REFERENCES roles(id),
  INDEX idx_user_roles_role(role_id)
);

INSERT IGNORE INTO user_roles(user_id, role_id)
SELECT u.id, r.id FROM users u CROSS JOIN roles r WHERE r.name = 'CANDIDATE';

CREATE TABLE IF NOT EXISTS candidate_profiles (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE,
  resume_url VARCHAR(1000),
  portfolio_url VARCHAR(1000),
  github_url VARCHAR(1000),
  linkedin_url VARCHAR(1000),
  preferred_job_roles VARCHAR(1000),
  preferred_locations VARCHAR(1000),
  work_mode_preferences VARCHAR(100),
  experience_years INT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_candidate_profile_user FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS recruiter_profiles (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE,
  job_title VARCHAR(150),
  department VARCHAR(150),
  approval_status VARCHAR(30) NOT NULL DEFAULT 'PENDING_APPROVAL',
  approved_by BIGINT,
  approved_at TIMESTAMP NULL,
  rejection_reason VARCHAR(1000),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_recruiter_profile_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_recruiter_profile_approver FOREIGN KEY (approved_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS companies (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  industry VARCHAR(150),
  description VARCHAR(5000),
  website VARCHAR(1000),
  logo_url VARCHAR(1000),
  company_size VARCHAR(50),
  location VARCHAR(200),
  verification_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
  verified_by BIGINT,
  verified_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_company_verifier FOREIGN KEY (verified_by) REFERENCES users(id),
  INDEX idx_company_name(name),
  INDEX idx_company_verification(verification_status)
);

CREATE TABLE IF NOT EXISTS company_members (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  company_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  permission VARCHAR(30) NOT NULL DEFAULT 'MEMBER',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_company_member_company FOREIGN KEY (company_id) REFERENCES companies(id),
  CONSTRAINT fk_company_member_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT uk_company_member UNIQUE (company_id, user_id),
  INDEX idx_company_member_user(user_id)
);

CREATE TABLE IF NOT EXISTS jobs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  company_id BIGINT NOT NULL,
  created_by BIGINT NOT NULL,
  title VARCHAR(180) NOT NULL,
  department VARCHAR(150),
  category VARCHAR(100),
  description VARCHAR(5000),
  responsibilities VARCHAR(5000),
  requirements VARCHAR(5000),
  benefits VARCHAR(3000),
  qualification VARCHAR(1000),
  experience_min INT,
  experience_max INT,
  job_type VARCHAR(20),
  work_mode VARCHAR(20),
  location VARCHAR(200),
  salary_min DECIMAL(12,2),
  salary_max DECIMAL(12,2),
  currency VARCHAR(10) NOT NULL DEFAULT 'USD',
  vacancies INT NOT NULL DEFAULT 1,
  application_deadline DATE,
  expected_joining_date DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
  published_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  version BIGINT NOT NULL DEFAULT 0,
  CONSTRAINT fk_job_company FOREIGN KEY (company_id) REFERENCES companies(id),
  CONSTRAINT fk_job_creator FOREIGN KEY (created_by) REFERENCES users(id),
  INDEX idx_job_status(status),
  INDEX idx_job_company_status(company_id,status),
  INDEX idx_job_deadline(application_deadline)
);

CREATE TABLE IF NOT EXISTS skills (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  normalized_name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS candidate_skills (
  candidate_id BIGINT NOT NULL,
  skill_id BIGINT NOT NULL,
  PRIMARY KEY (candidate_id, skill_id),
  CONSTRAINT fk_candidate_skill_profile FOREIGN KEY (candidate_id) REFERENCES candidate_profiles(id),
  CONSTRAINT fk_candidate_skill FOREIGN KEY (skill_id) REFERENCES skills(id)
);

CREATE TABLE IF NOT EXISTS job_skills (
  job_id BIGINT NOT NULL,
  skill_id BIGINT NOT NULL,
  required BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (job_id, skill_id),
  CONSTRAINT fk_job_skill_job FOREIGN KEY (job_id) REFERENCES jobs(id),
  CONSTRAINT fk_job_skill_skill FOREIGN KEY (skill_id) REFERENCES skills(id)
);

ALTER TABLE applications
  ADD COLUMN application_source VARCHAR(20) NOT NULL DEFAULT 'EXTERNAL',
  ADD COLUMN job_id BIGINT NULL,
  ADD COLUMN company_id BIGINT NULL,
  ADD COLUMN snapshot_company_name VARCHAR(150),
  ADD COLUMN snapshot_job_title VARCHAR(180),
  ADD COLUMN snapshot_job_description VARCHAR(5000),
  ADD COLUMN withdrawn BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN version BIGINT NOT NULL DEFAULT 0,
  ADD CONSTRAINT fk_application_job FOREIGN KEY (job_id) REFERENCES jobs(id),
  ADD CONSTRAINT fk_application_company FOREIGN KEY (company_id) REFERENCES companies(id),
  ADD CONSTRAINT uk_application_candidate_job UNIQUE (user_id, job_id),
  ADD INDEX idx_application_source(application_source),
  ADD INDEX idx_application_job(job_id);

CREATE TABLE IF NOT EXISTS notifications (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  type VARCHAR(40) NOT NULL,
  title VARCHAR(180) NOT NULL,
  message VARCHAR(2000) NOT NULL,
  reference_type VARCHAR(40),
  reference_id BIGINT,
  read_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notification_user FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_notification_user_read(user_id,read_at),
  INDEX idx_notification_created(created_at)
);

CREATE TABLE IF NOT EXISTS saved_jobs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  job_id BIGINT NOT NULL,
  saved_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_saved_job_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_saved_job_job FOREIGN KEY (job_id) REFERENCES jobs(id),
  CONSTRAINT uk_saved_job UNIQUE (user_id, job_id)
);

CREATE TABLE IF NOT EXISTS job_reports (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  job_id BIGINT NOT NULL,
  reported_by BIGINT NOT NULL,
  reason VARCHAR(1000) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
  resolution_notes VARCHAR(1000),
  reviewed_by BIGINT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_job_report_job FOREIGN KEY (job_id) REFERENCES jobs(id),
  CONSTRAINT fk_job_report_user FOREIGN KEY (reported_by) REFERENCES users(id),
  CONSTRAINT fk_job_report_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id),
  INDEX idx_job_report_status(status)
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  actor_id BIGINT,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(100) NOT NULL,
  entity_id BIGINT,
  reason VARCHAR(1000),
  metadata VARCHAR(5000),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES users(id),
  INDEX idx_audit_entity(entity_type,entity_id),
  INDEX idx_audit_created(created_at)
);

CREATE TABLE IF NOT EXISTS platform_settings (
  setting_key VARCHAR(100) PRIMARY KEY,
  setting_value VARCHAR(2000) NOT NULL,
  updated_by BIGINT,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_setting_updater FOREIGN KEY (updated_by) REFERENCES users(id)
);