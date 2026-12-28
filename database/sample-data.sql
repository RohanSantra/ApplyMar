-- Demo inserts are managed transactionally by com.applymar.demo.DemoDataSeeder.
-- Start the backend from backend/ with its default dev profile to fill the database.
-- This uses generated IDs, BCrypt passwords, linked records, and a completion marker.
-- See docs/SETUP_GUIDE.md for credentials and one-click frontend role shortcuts.
-- The following optional queries verify the seeded data in H2 or MySQL.

SELECT u.name, u.email, r.name AS role_name, u.account_status
FROM users u
JOIN user_roles ur ON ur.user_id = u.id
JOIN roles r ON r.id = ur.role_id
WHERE u.email LIKE '%@demo.applymar.test';

SELECT name, verification_status FROM companies;
SELECT title, status, application_deadline FROM jobs;
SELECT company_name, job_title, application_source, status FROM applications;
SELECT action, reason, created_at FROM audit_logs WHERE action = 'DEMO_DATA_SEEDED_V1';
