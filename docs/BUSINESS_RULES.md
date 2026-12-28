# Business Rules

- Every application belongs to an authenticated user.
- Company name, job title and applied date are mandatory.
- Interview local dates cannot precede the application date.
- Status changes create timeline history and update stage timestamps.
- Each application receives eight default checklist tasks.
- Checklist progress is completed tasks / total tasks rounded to nearest whole percent.
- Stale means seven or more days in the current stage and not selected/rejected.
- Automatic reminder offsets may not be duplicated or scheduled in the past.
- Email delivery is not reminder completion and retries at most three times.
