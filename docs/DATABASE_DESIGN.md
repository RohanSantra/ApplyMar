# Database Design

Seven tables: users, applications, application_status_history, interviews, interview_questions, checklist_items and reminders. Applications belong to users; status history, interviews, checklist items and reminders belong to applications; questions belong to interviews; reminders may optionally belong to interviews. TIMESTAMP fields use UTC/Hibernate UTC normalization. Enum columns use STRING values.
