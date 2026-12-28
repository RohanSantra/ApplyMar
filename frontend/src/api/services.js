import { api } from './client.js';

const query = (params) => ({ params });

export const authApi = {
  configuration: () => api.get('/api/public/auth-config'),
  captcha: () => api.get('/api/public/captcha'),
  demoAccounts: () => api.get('/api/public/demo-accounts'),
  csrf: () => api.get('/api/auth/csrf'),
  me: () => api.get('/api/auth/me'),
  login: (payload) => api.post('/api/auth/login', payload),
  registerCandidate: (payload) => api.post('/api/auth/register', payload),
  registerRecruiter: (payload) => api.post('/api/auth/register/recruiter', payload),
  logout: () => api.post('/api/auth/logout'),
};

export const publicApi = {
  jobs: (params = {}, config = {}) => api.get('/api/public/jobs', { ...query(params), ...config }),
  job: (id, config = {}) => api.get(`/api/public/jobs/${id}`, config),
};

export const profileApi = {
  get: () => api.get('/api/profile'),
  update: (payload) => api.put('/api/profile', payload),
  updatePassword: (payload) => api.patch('/api/profile/password', payload),
  preferences: (payload) => api.patch('/api/profile/preferences', payload),
};

export const candidateApi = {
  dashboard: (config = {}) => api.get('/api/dashboard', config),
  applications: (params = {}, config = {}) => api.get('/api/applications', { ...query(params), ...config }),
  application: (id, config = {}) => api.get(`/api/applications/${id}`, config),
  createExternalApplication: (payload) => api.post('/api/candidate/applications/external', payload),
  updateApplication: (id, payload) => api.put(`/api/applications/${id}`, payload),
  updateExternalStatus: (id, status, notes = '') => api.patch(`/api/applications/${id}/status`, { status, notes }),
  favourite: (id, value) => api.patch(`/api/applications/${id}/favourite`, { value }),
  archive: (id, value) => api.patch(`/api/applications/${id}/archive`, { value }),
  deleteApplication: (id) => api.delete(`/api/applications/${id}`),
  history: (id) => api.get(`/api/applications/${id}/history`),
  duplicate: (id) => api.post(`/api/applications/${id}/duplicate`),
  applyToJob: (id) => api.post(`/api/candidate/jobs/${id}/apply`),
  savedJobs: (params = {}) => api.get('/api/candidate/saved-jobs', query(params)),
  saveJob: (id) => api.post(`/api/candidate/saved-jobs/${id}`),
  unsaveJob: (id) => api.delete(`/api/candidate/saved-jobs/${id}`),
  pipeline: () => api.get('/api/pipeline'),
  checklist: (applicationId) => api.get(`/api/applications/${applicationId}/checklist`),
  createChecklistItem: (applicationId, payload) => api.post(`/api/applications/${applicationId}/checklist`, payload),
  updateChecklistItem: (id, payload) => api.put(`/api/checklist/${id}`, payload),
  completeChecklistItem: (id, completed) => api.patch(`/api/checklist/${id}/complete`, { completed }),
  deleteChecklistItem: (id) => api.delete(`/api/checklist/${id}`),
  resetChecklist: (applicationId) => api.post(`/api/applications/${applicationId}/checklist/reset`),
  interviews: () => api.get('/api/interviews'),
  interview: (id) => api.get(`/api/interviews/${id}`),
  applicationInterviews: (applicationId) => api.get(`/api/applications/${applicationId}/interviews`),
  createInterview: (applicationId, payload) => api.post(`/api/applications/${applicationId}/interviews`, payload),
  updateInterview: (id, payload) => api.put(`/api/interviews/${id}`, payload),
  deleteInterview: (id) => api.delete(`/api/interviews/${id}`),
  cancelInterview: (id) => api.patch(`/api/interviews/${id}/cancel`),
  questions: (params = {}) => api.get('/api/questions', query(params)),
  interviewQuestions: (id) => api.get(`/api/interviews/${id}/questions`),
  addQuestion: (id, payload) => api.post(`/api/interviews/${id}/questions`, payload),
  updateQuestion: (id, payload) => api.put(`/api/questions/${id}`, payload),
  deleteQuestion: (id) => api.delete(`/api/questions/${id}`),
  reminders: (params = {}) => api.get('/api/reminders', query(params)),
  reminderSummary: () => api.get('/api/reminders/summary'),
  createReminder: (applicationId, payload) => api.post(`/api/applications/${applicationId}/reminders`, payload),
  updateReminder: (id, payload) => api.put(`/api/reminders/${id}`, payload),
  completeReminder: (id, completed = true) => api.patch(`/api/reminders/${id}/complete`, { completed }),
  snoozeReminder: (id, minutes = 30) => api.patch(`/api/reminders/${id}/snooze`, { minutes }),
  deleteReminder: (id) => api.delete(`/api/reminders/${id}`),
  calendar: (month) => api.get('/api/calendar', query({ month })),
};

export const recruiterApi = {
  company: () => api.get('/api/recruiter/company'),
  createCompany: (payload) => api.post('/api/recruiter/company', payload),
  updateCompany: (payload) => api.put('/api/recruiter/company', payload),
  jobs: (params = {}) => api.get('/api/recruiter/jobs', query(params)),
  job: (id) => api.get(`/api/recruiter/jobs/${id}`),
  createJob: (payload) => api.post('/api/recruiter/jobs', payload),
  updateJob: (id, payload) => api.put(`/api/recruiter/jobs/${id}`, payload),
  updateJobStatus: (id, status) => api.patch(`/api/recruiter/jobs/${id}/status`, { status }),
  applicants: (jobId, params = {}) => api.get(`/api/recruiter/jobs/${jobId}/applicants`, query(params)),
  application: (id) => api.get(`/api/recruiter/applications/${id}`),
  updateApplicationStatus: (id, status, notes = '') => api.patch(`/api/recruiter/applications/${id}/status`, { status, notes }),
  pipeline: (jobId, params = {}) => api.get(`/api/recruiter/jobs/${jobId}/pipeline`, query(params)),
};

export const adminApi = {
  users: (params = {}) => api.get('/api/admin/users', query(params)),
  user: (id) => api.get(`/api/admin/users/${id}`),
  updateUserStatus: (id, status, reason) => api.patch(`/api/admin/users/${id}/status`, { status, reason }),
  recruiters: (params = {}) => api.get('/api/admin/recruiters', query(params)),
  updateRecruiterApproval: (id, approved, reason) => api.patch(`/api/admin/recruiters/${id}/approval`, { approved, reason }),
  companies: (params = {}) => api.get('/api/admin/companies', query(params)),
  updateCompanyVerification: (id, status, reason) => api.patch(`/api/admin/companies/${id}/verification`, { status, reason }),
  auditLogs: (params = {}) => api.get('/api/admin/audit-logs', query(params)),
};

export const notificationsApi = {
  list: (params = {}) => api.get('/api/notifications', query(params)),
  unreadCount: () => api.get('/api/notifications/unread-count'),
  markRead: (id) => api.patch(`/api/notifications/${id}/read`),
  markAllRead: () => api.patch('/api/notifications/read-all'),
};
