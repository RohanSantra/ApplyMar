const candidate = {
  id: 101,
  name: 'Avery Morgan',
  email: 'avery@example.test',
  avatarUrl: null,
  authProvider: 'LOCAL',
  emailVerified: true,
  hasPassword: true,
  googleConnected: false,
  emailRemindersEnabled: true,
  roles: ['CANDIDATE'],
  effectivePermissions: ['application:manage-own', 'profile:manage-own', 'job:discover'],
  accountStatus: 'ACTIVE',
  approvalStatus: null,
  profileCompleted: true,
};

const recruiter = {
  id: 202,
  name: 'Jordan Lee',
  email: 'jordan@example.test',
  avatarUrl: null,
  authProvider: 'LOCAL',
  emailVerified: true,
  hasPassword: true,
  googleConnected: false,
  emailRemindersEnabled: true,
  roles: ['RECRUITER'],
  effectivePermissions: ['job:manage-company', 'applicant:review-company', 'profile:manage-own'],
  accountStatus: 'ACTIVE',
  approvalStatus: 'APPROVED',
  profileCompleted: true,
};

const pendingRecruiter = {
  ...recruiter,
  id: 203,
  name: 'Taylor Quinn',
  email: 'taylor@example.test',
  effectivePermissions: ['profile:manage-own'],
  accountStatus: 'PENDING_APPROVAL',
  approvalStatus: 'PENDING_APPROVAL',
  profileCompleted: false,
};

const admin = {
  id: 303,
  name: 'Morgan Ellis',
  email: 'morgan@example.test',
  avatarUrl: null,
  authProvider: 'LOCAL',
  emailVerified: true,
  hasPassword: true,
  googleConnected: false,
  emailRemindersEnabled: false,
  roles: ['ADMIN'],
  effectivePermissions: ['platform:administer', 'user:suspend', 'recruiter:approve'],
  accountStatus: 'ACTIVE',
  approvalStatus: null,
  profileCompleted: true,
};

export const demoUsers = {
  CANDIDATE: candidate,
  RECRUITER: recruiter,
  PENDING_RECRUITER: pendingRecruiter,
  ADMIN: admin,
};

export const mockStore = {
  currentRole: 'CANDIDATE',
  authenticated: true,
  jobs: [
    {
      id: 501, companyId: 81, companyName: 'Northstar Labs', createdBy: 202, title: 'Product Designer',
      department: 'Product', category: 'Design', description: 'Shape thoughtful workflow tools for teams solving complex problems.',
      responsibilities: 'Work with product and engineering to make clear, accessible experiences.',
      requirements: 'Portfolio demonstrating shipped product work; strong interaction design fundamentals.',
      benefits: 'Flexible work, learning budget, generous leave.', qualification: 'Degree or equivalent experience',
      experienceMin: 3, experienceMax: 6, jobType: 'FULL_TIME', workMode: 'HYBRID', location: 'Toronto, ON',
      salaryMin: 105000, salaryMax: 135000, currency: 'CAD', vacancies: 1,
      applicationDeadline: '2027-01-30', expectedJoiningDate: null, status: 'PUBLISHED',
      publishedAt: '2026-12-01T10:00:00Z', createdAt: '2026-11-28T10:00:00Z', updatedAt: '2026-12-01T10:00:00Z',
    },
    {
      id: 502, companyId: 82, companyName: 'Cedar Health', createdBy: 202, title: 'Frontend Engineer',
      department: 'Engineering', category: 'Software', description: 'Build accessible digital tools that help people navigate care.',
      responsibilities: 'Deliver reliable React interfaces and collaborate in a small product team.',
      requirements: 'Experience building production web applications and testing user-facing flows.',
      benefits: 'Remote-first team, health coverage, annual development budget.', qualification: null,
      experienceMin: 2, experienceMax: 5, jobType: 'FULL_TIME', workMode: 'REMOTE', location: 'Canada',
      salaryMin: 95000, salaryMax: 125000, currency: 'CAD', vacancies: 2,
      applicationDeadline: '2027-02-15', expectedJoiningDate: null, status: 'PUBLISHED',
      publishedAt: '2026-12-03T10:00:00Z', createdAt: '2026-12-02T10:00:00Z', updatedAt: '2026-12-03T10:00:00Z',
    },
    {
      id: 503, companyId: 81, companyName: 'Northstar Labs', createdBy: 202, title: 'Research Operations Associate',
      department: 'Research', category: 'Operations', description: 'Help research teams run inclusive, well-organized studies.',
      responsibilities: 'Coordinate participant scheduling and keep study materials organized.',
      requirements: 'Strong communication and organizational skills.',
      benefits: 'Flexible schedule and paid learning time.', qualification: null,
      experienceMin: 0, experienceMax: 2, jobType: 'CONTRACT', workMode: 'ONSITE', location: 'Toronto, ON',
      salaryMin: null, salaryMax: null, currency: 'CAD', vacancies: 1,
      applicationDeadline: '2027-01-10', expectedJoiningDate: null, status: 'DRAFT',
      publishedAt: null, createdAt: '2026-12-06T10:00:00Z', updatedAt: '2026-12-06T10:00:00Z',
    },
  ],
  applications: [
    {
      id: 701, companyName: 'Northstar Labs', jobTitle: 'Product Designer', jobType: 'FULL_TIME',
      workMode: 'HYBRID', location: 'Toronto, ON', salary: 'CAD 105,000–135,000',
      jobUrl: null, jobDescription: 'Shape thoughtful workflow tools for teams solving complex problems.',
      recruiterName: null, recruiterEmail: null, recruiterPhone: null, status: 'INTERVIEW',
      source: 'INTERNAL', priority: 'HIGH', favourite: true, archived: false, appliedDate: '2026-12-02',
      deadline: '2027-01-30', interviewCount: 1, checklistProgress: 2, pendingReminderCount: 1,
      daysInCurrentStage: 4, stale: false, createdAt: '2026-12-02T10:00:00Z', updatedAt: '2026-12-08T10:00:00Z',
      statusUpdatedAt: '2026-12-08T10:00:00Z',
    },
    {
      id: 702, companyName: 'Cedar Health', jobTitle: 'Frontend Engineer', jobType: 'FULL_TIME',
      workMode: 'REMOTE', location: 'Canada', salary: 'CAD 95,000–125,000',
      jobUrl: null, jobDescription: 'Build accessible digital tools that help people navigate care.',
      recruiterName: null, recruiterEmail: null, recruiterPhone: null, status: 'SHORTLISTED',
      source: 'INTERNAL', priority: 'NORMAL', favourite: false, archived: false, appliedDate: '2026-12-05',
      deadline: '2027-02-15', interviewCount: 0, checklistProgress: 1, pendingReminderCount: 0,
      daysInCurrentStage: 2, stale: false, createdAt: '2026-12-05T10:00:00Z', updatedAt: '2026-12-10T10:00:00Z',
      statusUpdatedAt: '2026-12-10T10:00:00Z',
    },
    {
      id: 703, companyName: 'Harbour Studio', jobTitle: 'Design Systems Consultant', jobType: 'CONTRACT',
      workMode: 'REMOTE', location: 'Remote', salary: 'CAD 80/hour',
      jobUrl: 'https://example.test/jobs/design-systems', jobDescription: 'A short-term design systems engagement.',
      recruiterName: 'Alex Chen', recruiterEmail: 'alex@example.test', recruiterPhone: null, status: 'APPLIED',
      source: 'EXTERNAL', priority: 'NORMAL', favourite: false, archived: false, appliedDate: '2026-12-07',
      deadline: null, interviewCount: 0, checklistProgress: 0, pendingReminderCount: 1,
      daysInCurrentStage: 5, stale: false, createdAt: '2026-12-07T10:00:00Z', updatedAt: '2026-12-07T10:00:00Z',
      statusUpdatedAt: '2026-12-07T10:00:00Z',
    },
  ],
  savedJobIds: [502],
  histories: {
    701: [
      { id: 1, previousStatus: 'APPLIED', newStatus: 'SHORTLISTED', notes: 'Application shortlisted', changedAt: '2026-12-05T12:00:00Z' },
      { id: 2, previousStatus: 'SHORTLISTED', newStatus: 'INTERVIEW', notes: 'Interview stage', changedAt: '2026-12-08T10:00:00Z' },
    ],
  },
  checklists: {
    701: [
      { id: 1, title: 'Review the role and team', description: 'Note questions about the product and team.', category: 'RESEARCH', completed: true },
      { id: 2, title: 'Prepare portfolio walkthrough', description: 'Choose a project and explain the decisions.', category: 'PREPARATION', completed: true },
      { id: 3, title: 'Confirm interview details', description: 'Check the schedule and meeting link.', category: 'INTERVIEW', completed: false },
    ],
  },
  interviews: [
    { id: 801, applicationId: 701, companyName: 'Northstar Labs', jobTitle: 'Product Designer', roundName: 'SCREENING', scheduledAt: '2026-12-18T16:00:00Z', mode: 'ONLINE', venue: 'Video call', interviewer: 'Recruiting team', result: 'SCHEDULED', notes: 'Review portfolio and role scope.', feedback: null, selfRating: null, improvementAreas: null, questionCount: 1, reminderIds: [], createdAt: '2026-12-08T10:00:00Z', updatedAt: '2026-12-08T10:00:00Z' },
  ],
  questions: [
    { id: 901, interviewId: 801, question: 'Tell me about a product problem you helped solve.', answer: '', improvedAnswer: '', category: 'Behavioral', companyName: 'Northstar Labs', jobTitle: 'Product Designer' },
  ],
  reminders: [
    { id: 1001, applicationId: 701, interviewId: null, companyName: 'Northstar Labs', jobTitle: 'Product Designer', title: 'Review portfolio case study', description: 'Prepare a concise walkthrough.', type: 'INTERVIEW', remindAt: '2026-12-17T17:00:00Z', status: 'PENDING', inAppEnabled: true, emailEnabled: false, emailStatus: 'DISABLED', automatic: false, completed: false },
  ],
  notifications: [
    { id: 1101, type: 'APPLICATION_STATUS', title: 'Application update', message: 'Your application for Frontend Engineer was shortlisted.', referenceType: 'APPLICATION', referenceId: 702, readAt: null, createdAt: '2026-12-10T10:00:00Z' },
  ],
  company: { id: 81, name: 'Northstar Labs', website: 'https://northstar.example.test', description: 'A fictional product studio for this development demo.', location: 'Toronto, ON', verificationStatus: 'VERIFIED' },
  users: [
    { ...candidate, accountStatus: 'ACTIVE' },
    { ...recruiter, accountStatus: 'ACTIVE' },
    { ...pendingRecruiter, accountStatus: 'PENDING_APPROVAL' },
    { id: 404, name: 'Sam Rivera', email: 'sam@example.test', roles: ['CANDIDATE'], accountStatus: 'ACTIVE', approvalStatus: null, profileCompleted: false },
  ],
  companies: [
    { id: 81, name: 'Northstar Labs', website: 'https://northstar.example.test', location: 'Toronto, ON', verificationStatus: 'VERIFIED' },
    { id: 82, name: 'Cedar Health', website: 'https://cedar.example.test', location: 'Canada', verificationStatus: 'PENDING' },
  ],
  auditLogs: [
    { id: 1201, actor: 'Morgan Ellis', action: 'RECRUITER_APPROVED', resource: 'User #202', createdAt: '2026-11-30T14:00:00Z', result: 'SUCCESS' },
  ],
};

export function currentMockUser() {
  return demoUsers[mockStore.currentRole] ?? candidate;
}

export function switchMockRole(role) {
  if (!demoUsers[role]) return currentMockUser();
  mockStore.currentRole = role;
  mockStore.authenticated = true;
  return currentMockUser();
}

export function resetMockSession() {
  mockStore.authenticated = false;
  return null;
}

export function signInMock(role = mockStore.currentRole) {
  mockStore.currentRole = demoUsers[role] ? role : 'CANDIDATE';
  mockStore.authenticated = true;
  return currentMockUser();
}
