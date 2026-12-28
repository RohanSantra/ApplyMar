import { currentMockUser, demoUsers, mockStore, resetMockSession, signInMock } from './store.js';

class MockApiError extends Error {
  constructor(status, message, errors = null) {
    super(message);
    this.response = { status, data: { success: false, message, errors } };
  }
}

const clone = (value) => structuredClone(value);
const envelope = (data) => data;
const pageOf = (items, params = {}) => {
  const page = Math.max(0, Number(params.page) || 0);
  const size = Math.min(100, Math.max(1, Number(params.size) || 10));
  const start = page * size;
  return { items: clone(items.slice(start, start + size)), page, size, totalElements: items.length, totalPages: Math.ceil(items.length / size) };
};
const ensureRole = (role) => {
  if (!mockStore.authenticated) throw new MockApiError(401, 'Please sign in to continue.');
  if (!currentMockUser().roles.includes(role)) throw new MockApiError(403, 'You do not have permission to perform this action.');
};
const getApp = (id) => {
  const app = mockStore.applications.find((item) => item.id === Number(id));
  if (!app) throw new MockApiError(404, 'Application not found.');
  return app;
};
const userRole = () => currentMockUser().roles[0];
const nextId = (list) => Math.max(0, ...list.map((entry) => Number(entry.id) || 0)) + 1;
const normalize = (value) => String(value ?? '').toLowerCase();
const candidateApps = () => mockStore.applications;
const recruiterApps = () => mockStore.applications.filter((application) => mockStore.jobs.some((job) => job.title === application.jobTitle && job.companyName === application.companyName));

export async function mockRequest(method, rawUrl, body, config = {}) {
  await new Promise((resolve) => setTimeout(resolve, 90));
  const url = new URL(rawUrl, 'http://mock.local');
  const path = url.pathname;
  const params = { ...Object.fromEntries(url.searchParams), ...(config.params ?? {}) };
  const payload = typeof body === 'string' ? JSON.parse(body || '{}') : body ?? {};
  const currentUser = currentMockUser();
  const m = method.toLowerCase();
  if (m === 'get' && path === '/api/public/auth-config') return { googleEnabled: false, captchaProvider: 'NONE', recaptchaSiteKey: null };

  if (m === 'get' && path === '/api/auth/csrf') return envelope({ headerName: 'X-XSRF-TOKEN', token: 'development-only-csrf' });
  if (m === 'get' && path === '/api/public/demo-accounts') return {
    password: 'Demo@12345678',
    accounts: Object.entries(demoUsers).map(([role, user]) => ({ role, name: user.name, email: user.email, label: ({ CANDIDATE: 'Candidate', RECRUITER: 'Recruiter', ADMIN: 'Admin', PENDING_RECRUITER: 'Pending recruiter' })[role] })),
  };
  if (m === 'post' && path === '/api/auth/login') {
    const account = Object.entries(demoUsers).find(([, user]) => user.email === payload.email?.trim().toLowerCase());
    return envelope(signInMock(account?.[0]));
  }
  if (m === 'post' && path.startsWith('/api/auth/register')) {
    const role = path.endsWith('/recruiter') ? 'PENDING_RECRUITER' : 'CANDIDATE';
    mockStore.currentRole = role;
    mockStore.authenticated = true;
    return envelope(currentMockUser());
  }
  if (m === 'get' && path === '/api/auth/me') {
    if (!mockStore.authenticated) throw new MockApiError(401, 'No active session.');
    return envelope(currentMockUser());
  }
  if (m === 'post' && path === '/api/auth/logout') {
    resetMockSession();
    return null;
  }

  if (m === 'get' && path === '/api/public/jobs') {
    const query = normalize(params.search);
    const jobs = mockStore.jobs.filter((job) => job.status === 'PUBLISHED' && (!query || `${job.title} ${job.companyName} ${job.location}`.toLowerCase().includes(query)) && (!params.workMode || job.workMode === params.workMode) && (!params.jobType || job.jobType === params.jobType));
    return envelope(pageOf(jobs, params));
  }
  const publicJob = path.match(/^\/api\/public\/jobs\/(\d+)$/);
  if (m === 'get' && publicJob) {
    const job = mockStore.jobs.find((item) => item.id === Number(publicJob[1]) && item.status === 'PUBLISHED');
    if (!job) throw new MockApiError(404, 'This job is no longer available.');
    return envelope(clone(job));
  }
  const internalApply = path.match(/^\/api\/candidate\/jobs\/(\d+)\/apply$/);
  if (m === 'post' && internalApply) {
    ensureRole('CANDIDATE');
    const job = mockStore.jobs.find((item) => item.id === Number(internalApply[1]) && item.status === 'PUBLISHED');
    if (!job) throw new MockApiError(404, 'This job is no longer available.');
    if (mockStore.applications.some((item) => item.source === 'INTERNAL' && item.jobTitle === job.title && item.companyName === job.companyName)) throw new MockApiError(409, 'You have already applied to this job.');
    const application = {
      id: nextId(mockStore.applications), companyName: job.companyName, jobTitle: job.title, jobType: job.jobType,
      workMode: job.workMode, location: job.location, salary: `${job.currency} ${job.salaryMin ?? ''}${job.salaryMax ? `–${job.salaryMax}` : ''}`.trim(),
      jobUrl: null, jobDescription: job.description, recruiterName: null, recruiterEmail: null, recruiterPhone: null,
      status: 'APPLIED', source: 'INTERNAL', priority: 'NORMAL', favourite: false, archived: false,
      appliedDate: new Date().toISOString().slice(0, 10), deadline: job.applicationDeadline,
      interviewCount: 0, checklistProgress: 0, pendingReminderCount: 0, daysInCurrentStage: 0, stale: false,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    };
    mockStore.applications.unshift(application);
    mockStore.checklists[application.id] = [{ id: nextId([]), title: 'Review the job and company', category: 'RESEARCH', completed: false }];
    return envelope(clone(application));
  }
  if (m === 'get' && path === '/api/candidate/saved-jobs') {
    ensureRole('CANDIDATE');
    return envelope(pageOf(mockStore.jobs.filter((job) => mockStore.savedJobIds.includes(job.id)), params));
  }
  const savedJob = path.match(/^\/api\/candidate\/saved-jobs\/(\d+)$/);
  if (m === 'post' && savedJob) {
    ensureRole('CANDIDATE');
    const id = Number(savedJob[1]);
    if (!mockStore.jobs.some((job) => job.id === id)) throw new MockApiError(404, 'Job not found.');
    if (mockStore.savedJobIds.includes(id)) throw new MockApiError(409, 'Job is already saved.');
    mockStore.savedJobIds.unshift(id);
    return null;
  }
  if (m === 'delete' && savedJob) {
    ensureRole('CANDIDATE');
    mockStore.savedJobIds = mockStore.savedJobIds.filter((id) => id !== Number(savedJob[1]));
    return null;
  }

  if (path === '/api/profile') {
    if (m === 'get') return envelope({ ...clone(currentUser), phone: '', education: '', skills: 'Product design, Research', bio: '', timezone: 'America/Toronto' });
    if (m === 'put') return envelope({ ...clone(currentUser), ...payload, profileCompleted: true });
  }
  if (path === '/api/profile/preferences' && m === 'patch') return envelope({ ...clone(currentUser), ...payload });
  if (path === '/api/profile/password' && m === 'patch') return envelope(null);

  if (path === '/api/dashboard' && m === 'get') {
    if (userRole() === 'RECRUITER') {
      ensureRole('RECRUITER');
      const jobs = mockStore.jobs.filter((job) => job.createdBy === currentUser.id || job.companyId === mockStore.company.id);
      return envelope({
        stats: { activeJobs: jobs.filter((job) => job.status === 'PUBLISHED').length, totalJobs: jobs.length },
        jobs: clone(jobs),
      });
    }
    ensureRole('CANDIDATE');
    const apps = candidateApps();
    return envelope({
      stats: {
        totalApplications: apps.length, activeApplications: apps.filter((a) => !['SELECTED', 'REJECTED'].includes(a.status)).length,
        selectedApplications: apps.filter((a) => a.status === 'SELECTED').length, rejectedApplications: apps.filter((a) => a.status === 'REJECTED').length,
        interviewsScheduled: mockStore.interviews.length, pendingReminders: mockStore.reminders.filter((r) => !r.completed).length,
        overdueReminders: 0, emailsSent: 0,
      },
      conversion: { selectionRate: 0, rejectionRate: 0, interviewRate: 33.3 },
      statusDistribution: ['APPLIED', 'SHORTLISTED', 'INTERVIEW', 'SELECTED', 'REJECTED'].map((status) => ({ status, count: apps.filter((a) => a.status === status).length })),
      applicationActivity: [], recentApplications: apps.slice(0, 4).map((a) => ({ id: a.id, companyName: a.companyName, jobTitle: a.jobTitle, status: a.status, updatedAt: a.updatedAt })),
      upcomingInterviews: clone(mockStore.interviews).slice(0, 3),
      upcomingReminders: clone(mockStore.reminders).slice(0, 3),
      actionRequired: [],
    });
  }

  if (path === '/api/applications' && m === 'get') {
    ensureRole('CANDIDATE');
    let list = candidateApps().filter((item) => (params.search ? `${item.companyName} ${item.jobTitle}`.toLowerCase().includes(normalize(params.search)) : true));
    if (params.status) list = list.filter((item) => item.status === params.status);
    if (params.archived !== undefined) list = list.filter((item) => item.archived === (params.archived === 'true' || params.archived === true));
    if (params.favourite !== undefined) list = list.filter((item) => item.favourite === (params.favourite === 'true' || params.favourite === true));
    return envelope({ ...pageOf(list, params), items: pageOf(list, params).items.map((item) => ({ ...clone(item), source: item.source })) });
  }
  if ((path === '/api/applications' || path === '/api/candidate/applications/external') && m === 'post') {
    ensureRole('CANDIDATE');
    const application = { id: nextId(mockStore.applications), ...payload, status: 'APPLIED', source: 'EXTERNAL', favourite: false, archived: false, interviewCount: 0, checklistProgress: 0, pendingReminderCount: 0, daysInCurrentStage: 0, stale: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    mockStore.applications.unshift(application);
    return envelope(clone(application));
  }
  const applicationRoute = path.match(/^\/api\/applications\/(\d+)(?:\/(.*))?$/);
  if (applicationRoute) {
    ensureRole('CANDIDATE');
    const [, id, action = ''] = applicationRoute;
    const app = getApp(id);
    if (m === 'get' && action === '') return envelope(clone(app));
    if (m === 'get' && action === 'history') return envelope(clone(mockStore.histories[id] ?? []));
    if (m === 'put' && action === '') {
      Object.assign(app, payload, { updatedAt: new Date().toISOString() });
      return envelope(clone(app));
    }
    if (m === 'delete' && action === '') {
      mockStore.applications = mockStore.applications.filter((item) => item.id !== Number(id));
      return null;
    }
    if (m === 'patch' && action === 'status') {
      if (app.source === 'INTERNAL') throw new MockApiError(403, 'Hiring status is controlled by the recruiter.');
      app.status = payload.status;
      app.updatedAt = new Date().toISOString();
      return envelope(clone(app));
    }
    if (m === 'patch' && action === 'favourite') {
      app.favourite = Boolean(payload.value);
      return envelope(clone(app));
    }
    if (m === 'patch' && action === 'archive') {
      app.archived = Boolean(payload.value);
      return envelope(clone(app));
    }
    if (m === 'post' && action === 'duplicate') {
      const copy = { ...clone(app), id: nextId(mockStore.applications), status: 'APPLIED', createdAt: new Date().toISOString() };
      mockStore.applications.unshift(copy);
      return envelope(copy);
    }
    if (action === 'interviews' && m === 'get') return envelope(clone(mockStore.interviews.filter((item) => item.applicationId === Number(id))));
    if (action === 'interviews' && m === 'post') {
      const interview = { id: nextId(mockStore.interviews), applicationId: Number(id), companyName: app.companyName, jobTitle: app.jobTitle, ...payload, result: 'SCHEDULED', questionCount: 0, reminderIds: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      mockStore.interviews.push(interview);
      return envelope(clone(interview));
    }
    if (action === 'reminders' && m === 'post') {
      const reminder = { id: nextId(mockStore.reminders), applicationId: Number(id), interviewId: null, companyName: app.companyName, jobTitle: app.jobTitle, ...payload, status: 'PENDING', emailStatus: payload.emailEnabled ? 'PENDING' : 'DISABLED', automatic: false, completed: false };
      mockStore.reminders.push(reminder);
      return envelope(clone(reminder));
    }
  }
  if (path === '/api/pipeline' && m === 'get') {
    ensureRole('CANDIDATE');
    return envelope({
      totalApplications: mockStore.applications.length,
      stages: ['APPLIED', 'SHORTLISTED', 'INTERVIEW', 'SELECTED', 'REJECTED'].map((status) => ({
        status, count: mockStore.applications.filter((app) => app.status === status).length,
        applications: clone(mockStore.applications.filter((app) => app.status === status).map((app) => ({ id: app.id, companyName: app.companyName, jobTitle: app.jobTitle, priority: app.priority, daysInCurrentStage: app.daysInCurrentStage, favourite: app.favourite, stale: app.stale }))),
      })),
    });
  }

  const checklistRoute = path.match(/^\/api\/applications\/(\d+)\/checklist(?:\/reset)?$/);
  if (checklistRoute && m === 'get') {
    const items = clone(mockStore.checklists[checklistRoute[1]] ?? []);
    const completed = items.filter((item) => item.completed).length;
    return envelope({ applicationId: Number(checklistRoute[1]), totalTasks: items.length, completedTasks: completed, pendingTasks: items.length - completed, progress: items.length ? Math.round(completed / items.length * 100) : 0, readiness: items.length && completed === items.length ? 'READY' : 'IN_PROGRESS', items });
  }
  if (checklistRoute && m === 'post' && path.endsWith('/reset')) return envelope({ applicationId: Number(checklistRoute[1]), items: clone(mockStore.checklists[checklistRoute[1]] ?? []) });
  if (checklistRoute && m === 'post') {
    const list = mockStore.checklists[checklistRoute[1]] ?? (mockStore.checklists[checklistRoute[1]] = []);
    const item = { id: nextId(list), ...payload, completed: false };
    list.push(item);
    return envelope({ id: item.id, title: item.title, category: item.category, priority: item.priority, completed: false, dueAt: item.dueAt ?? null, completedAt: null });
  }
  const checklistItem = path.match(/^\/api\/checklist\/(\d+)(?:\/complete)?$/);
  if (checklistItem) {
    const list = Object.values(mockStore.checklists).find((items) => items.some((item) => item.id === Number(checklistItem[1]))) ?? [];
    const item = list.find((entry) => entry.id === Number(checklistItem[1]));
    if (!item) throw new MockApiError(404, 'Checklist item not found.');
    if (m === 'put') Object.assign(item, payload);
    if (m === 'patch') item.completed = Boolean(payload.completed);
    if (m === 'delete') list.splice(list.indexOf(item), 1);
    return envelope(clone(item));
  }

  if (path === '/api/interviews' && m === 'get') return envelope(clone(mockStore.interviews));
  const interviewRoute = path.match(/^\/api\/interviews\/(\d+)(?:\/(cancel|questions))?$/);
  if (interviewRoute) {
    const interview = mockStore.interviews.find((item) => item.id === Number(interviewRoute[1]));
    if (!interview) throw new MockApiError(404, 'Interview not found.');
    if (m === 'get' && !interviewRoute[2]) return envelope(clone(interview));
    if (m === 'put' && !interviewRoute[2]) {
      Object.assign(interview, payload, { updatedAt: new Date().toISOString() });
      return envelope(clone(interview));
    }
    if (m === 'delete' && !interviewRoute[2]) {
      mockStore.interviews = mockStore.interviews.filter((item) => item.id !== interview.id);
      return null;
    }
    if (m === 'patch' && interviewRoute[2] === 'cancel') {
      interview.result = 'CANCELLED';
      return envelope(clone(interview));
    }
    if (interviewRoute[2] === 'questions' && m === 'get') return envelope(clone(mockStore.questions.filter((item) => item.interviewId === interview.id)));
    if (interviewRoute[2] === 'questions' && m === 'post') {
      const question = { id: nextId(mockStore.questions), interviewId: interview.id, ...payload, companyName: interview.companyName, jobTitle: interview.jobTitle, createdAt: new Date().toISOString() };
      mockStore.questions.push(question);
      interview.questionCount += 1;
      return envelope(clone(question));
    }
  }
  if (path === '/api/questions' && m === 'get') {
    const search = normalize(params.search);
    return envelope(clone(mockStore.questions.filter((item) => !search || `${item.question} ${item.category}`.toLowerCase().includes(search))));
  }
  const questionRoute = path.match(/^\/api\/questions\/(\d+)$/);
  if (questionRoute && (m === 'put' || m === 'delete')) {
    const item = mockStore.questions.find((entry) => entry.id === Number(questionRoute[1]));
    if (!item) throw new MockApiError(404, 'Question not found.');
    if (m === 'put') Object.assign(item, payload);
    if (m === 'delete') mockStore.questions = mockStore.questions.filter((entry) => entry.id !== item.id);
    return m === 'put' ? envelope(clone(item)) : null;
  }
  if (path === '/api/reminders' && m === 'get') {
    let list = mockStore.reminders;
    if (params.status) list = list.filter((item) => item.status === params.status);
    if (params.type) list = list.filter((item) => item.type === params.type);
    if (params.applicationId) list = list.filter((item) => item.applicationId === Number(params.applicationId));
    return envelope(clone(list));
  }
  if (path === '/api/reminders/summary' && m === 'get') {
    const completed = mockStore.reminders.filter((item) => item.completed).length;
    return envelope({ total: mockStore.reminders.length, overdue: 0, today: 0, upcoming: mockStore.reminders.length - completed, completed, notificationCount: mockStore.notifications.filter((item) => !item.readAt).length });
  }
  const reminderRoute = path.match(/^\/api\/reminders\/(\d+)(?:\/(complete|snooze))?$/);
  if (reminderRoute) {
    const reminder = mockStore.reminders.find((item) => item.id === Number(reminderRoute[1]));
    if (!reminder) throw new MockApiError(404, 'Reminder not found.');
    if (m === 'put' && !reminderRoute[2]) {
      Object.assign(reminder, payload);
      return envelope(clone(reminder));
    }
    if (m === 'patch' && reminderRoute[2] === 'complete') {
      reminder.completed = payload.completed !== false;
      reminder.status = reminder.completed ? 'COMPLETED' : 'PENDING';
      reminder.completedAt = reminder.completed ? new Date().toISOString() : null;
      return envelope(clone(reminder));
    }
    if (m === 'patch' && reminderRoute[2] === 'snooze') {
      reminder.remindAt = new Date(Date.now() + (Number(payload.minutes) || 30) * 60000).toISOString();
      return envelope(clone(reminder));
    }
    if (m === 'delete' && !reminderRoute[2]) {
      mockStore.reminders = mockStore.reminders.filter((item) => item.id !== reminder.id);
      return null;
    }
  }
  if (path === '/api/calendar' && m === 'get') {
    const events = [
      ...mockStore.interviews.map((item) => ({ id: `interview-${item.id}`, referenceId: item.id, applicationId: item.applicationId, title: `${item.roundName.replaceAll('_', ' ')} · ${item.companyName}`, type: 'INTERVIEW', startAt: item.scheduledAt, completed: false })),
      ...mockStore.reminders.map((item) => ({ id: `reminder-${item.id}`, referenceId: item.id, applicationId: item.applicationId, title: item.title, type: 'REMINDER', startAt: item.remindAt, completed: item.completed })),
    ];
    return envelope(events.filter((event) => String(event.startAt).startsWith(String(params.month ?? ''))));
  }
  if (path === '/api/notifications' && m === 'get') return envelope(pageOf(mockStore.notifications, params));
  if (path === '/api/notifications/unread-count' && m === 'get') return envelope({ count: mockStore.notifications.filter((item) => !item.readAt).length });
  if (path === '/api/notifications/read-all' && m === 'patch') {
    mockStore.notifications.forEach((item) => { item.readAt = new Date().toISOString(); });
    return null;
  }
  const notification = path.match(/^\/api\/notifications\/(\d+)\/read$/);
  if (notification && m === 'patch') {
    const item = mockStore.notifications.find((entry) => entry.id === Number(notification[1]));
    if (!item) throw new MockApiError(404, 'Notification not found.');
    item.readAt = new Date().toISOString();
    return envelope(clone(item));
  }

  if (path === '/api/recruiter/company') {
    ensureRole('RECRUITER');
    if (m === 'get') return envelope(clone(mockStore.company));
    if (m === 'post' || m === 'put') {
      Object.assign(mockStore.company, payload);
      return envelope(clone(mockStore.company));
    }
  }
  if (path === '/api/recruiter/jobs' && m === 'get') {
    ensureRole('RECRUITER');
    return envelope(pageOf(mockStore.jobs.filter((job) => job.companyId === mockStore.company.id), params));
  }
  if (path === '/api/recruiter/jobs' && m === 'post') {
    ensureRole('RECRUITER');
    const job = { id: nextId(mockStore.jobs), ...payload, companyId: mockStore.company.id, companyName: mockStore.company.name, createdBy: currentUser.id, status: 'DRAFT', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    mockStore.jobs.unshift(job);
    return envelope(clone(job));
  }
  const recruiterJob = path.match(/^\/api\/recruiter\/jobs\/(\d+)(?:\/(status))?$/);
  if (recruiterJob) {
    ensureRole('RECRUITER');
    const job = mockStore.jobs.find((item) => item.id === Number(recruiterJob[1]));
    if (!job) throw new MockApiError(404, 'Job not found.');
    if (m === 'get' && !recruiterJob[2]) return envelope(clone(job));
    if (m === 'put' && !recruiterJob[2]) {
      Object.assign(job, payload, { updatedAt: new Date().toISOString() });
      return envelope(clone(job));
    }
    if (m === 'patch' && recruiterJob[2]) {
      job.status = payload.status;
      if (payload.status === 'PUBLISHED') job.publishedAt = new Date().toISOString();
      job.updatedAt = new Date().toISOString();
      return envelope(clone(job));
    }
  }
  const applicantRoute = path.match(/^\/api\/recruiter\/jobs\/(\d+)\/(applicants|pipeline)$/);
  if (applicantRoute && m === 'get') {
    ensureRole('RECRUITER');
    const job = mockStore.jobs.find((item) => item.id === Number(applicantRoute[1]));
    const list = recruiterApps().filter((app) => job && app.jobTitle === job.title);
    return envelope(pageOf(list.map((app) => ({ ...app, candidateName: 'Demo candidate' })), params));
  }
  const recruiterApp = path.match(/^\/api\/recruiter\/applications\/(\d+)(?:\/status)?$/);
  if (recruiterApp) {
    ensureRole('RECRUITER');
    const app = getApp(recruiterApp[1]);
    if (m === 'get' && !path.endsWith('/status')) return envelope(clone(app));
    if (m === 'patch' && path.endsWith('/status')) {
      app.status = payload.status;
      app.updatedAt = new Date().toISOString();
      mockStore.notifications.unshift({ id: nextId(mockStore.notifications), type: 'APPLICATION_STATUS', title: 'Application update', message: `Your application for ${app.jobTitle} has changed to ${app.status}.`, referenceType: 'APPLICATION', referenceId: app.id, readAt: null, createdAt: new Date().toISOString() });
      return envelope(clone(app));
    }
  }

  if (path === '/api/admin/users' && m === 'get') {
    ensureRole('ADMIN');
    const items = mockStore.users.filter((item) => !params.search || `${item.name} ${item.email}`.toLowerCase().includes(normalize(params.search)));
    return envelope(pageOf(items, params));
  }
  const adminUser = path.match(/^\/api\/admin\/users\/(\d+)(?:\/status)?$/);
  if (adminUser) {
    ensureRole('ADMIN');
    const item = mockStore.users.find((entry) => entry.id === Number(adminUser[1]));
    if (!item) throw new MockApiError(404, 'User not found.');
    if (m === 'get') return envelope(clone(item));
    if (m === 'patch') {
      item.accountStatus = payload.status;
      return envelope(clone(item));
    }
  }
  if (path === '/api/admin/recruiters' && m === 'get') {
    ensureRole('ADMIN');
    return envelope(pageOf(mockStore.users.filter((item) => item.roles?.includes('RECRUITER')), params));
  }
  const recruiterApproval = path.match(/^\/api\/admin\/recruiters\/(\d+)\/approval$/);
  if (recruiterApproval && m === 'patch') {
    ensureRole('ADMIN');
    const item = mockStore.users.find((entry) => entry.id === Number(recruiterApproval[1]));
    if (!item) throw new MockApiError(404, 'Recruiter not found.');
    item.approvalStatus = payload.approved ? 'APPROVED' : 'REJECTED';
    item.accountStatus = payload.approved ? 'ACTIVE' : 'DISABLED';
    return envelope(clone(item));
  }
  if (path === '/api/admin/companies' && m === 'get') {
    ensureRole('ADMIN');
    return envelope(pageOf(mockStore.companies, params));
  }
  const companyVerification = path.match(/^\/api\/admin\/companies\/(\d+)\/verification$/);
  if (companyVerification && m === 'patch') {
    ensureRole('ADMIN');
    const company = mockStore.companies.find((item) => item.id === Number(companyVerification[1]));
    if (!company) throw new MockApiError(404, 'Company not found.');
    company.verificationStatus = payload.status;
    return envelope(clone(company));
  }
  if (path === '/api/admin/audit-logs' && m === 'get') {
    ensureRole('ADMIN');
    return envelope(pageOf(mockStore.auditLogs, params));
  }

  throw new MockApiError(404, `No development mock is defined for ${m.toUpperCase()} ${path}.`);
}

