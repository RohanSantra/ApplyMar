# ApplyMar Role Permissions

## CANDIDATE

- Register publicly and manage only the candidate's own profile and tracker records.
- Discover published, verified-company jobs and apply to eligible internal jobs.
- Create and manage external application records.
- Save jobs, maintain private interviews, notes, question banks, checklists and reminders.
- Cannot control hiring status for internal applications.
- Cannot view another candidate's private records or recruiter-only applicant information.

## RECRUITER

- Registration requires administrator approval.
- May not publish jobs or access applicants before approval and account activation.
- May manage only companies with an active `company_members` membership.
- May create drafts and publish, pause, close or archive jobs belonging to its company.
- May review and update internal applicants belonging to its company.
- May schedule interviews and maintain recruiter evaluations.
- May not expose candidate private notes, preparation questions or other candidate-private content.
- May not manage external tracker applications.

## ADMIN

- May list and inspect platform users.
- May suspend or disable accounts with a reason.
- May approve or reject recruiter registrations with a reason.
- May verify or reject company profiles.
- May list and review audit logs.
- May not arbitrarily read candidate private notes or question banks.
- Is never granted by public candidate or recruiter registration.

## Account States

- `ACTIVE`: normal access for the assigned role.
- `PENDING_APPROVAL`: recruiter registration awaits approval; protected recruiter operations are denied.
- `SUSPENDED`: protected access is invalidated by `AccountStatusFilter`.
- `DISABLED`: account is deactivated and protected access is denied.

## Authorization Enforcement

- Spring Security namespace restrictions protect `/api/admin/**`, `/api/recruiter/**` and `/api/candidate/**`.
- Protected operations additionally validate account status, recruiter approval and company membership.
- Existing HTTP sessions are invalidated when the database account status becomes suspended or disabled.
