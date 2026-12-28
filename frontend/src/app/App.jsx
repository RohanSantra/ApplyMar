import { Suspense, lazy, useEffect } from 'react';
import { PermissionGuard, RoleGuard } from './guards.jsx';
import { currentPath, navigate, useCurrentPath } from './router.js';
import { useAuth } from './auth-context.jsx';
import { Loading } from '../components/ui.jsx';
import React from 'react';
import brand from '../assets/applymar.svg';

const publicPages = lazy(() => import('../features/public/Pages.jsx'));
const authPages = lazy(() => import('../features/auth/AuthPages.jsx'));
const candidatePages = lazy(() => import('../features/candidate/CandidatePages.jsx'));
const recruiterPages = lazy(() => import('../features/recruiter/RecruiterPages.jsx'));
const adminPages = lazy(() => import('../features/admin/AdminPages.jsx'));
const sharedPages = lazy(() => import('../features/notifications/NotificationPage.jsx'));

const routeDefinitions = [
  { pattern: /^\/$/, module: publicPages, exportName: 'LandingPage' },
  { pattern: /^\/jobs$/, module: publicPages, exportName: 'JobsPage' },
  { pattern: /^\/jobs\/(\d+)$/, module: publicPages, exportName: 'JobDetailsPage', keys: ['id'] },
  { pattern: /^\/login$/, module: authPages, exportName: 'LoginPage' },
  { pattern: /^\/register$/, module: authPages, exportName: 'RegisterPage' },
  { pattern: /^\/oauth-success$/, module: authPages, exportName: 'OAuthSuccessPage' },
  { pattern: /^\/oauth-error$/, module: authPages, exportName: 'OAuthErrorPage' },
  { pattern: /^\/notifications$/, module: sharedPages, exportName: 'NotificationPage', roles: ['CANDIDATE', 'RECRUITER', 'ADMIN'] },
  { pattern: /^\/candidate\/dashboard$/, module: candidatePages, exportName: 'CandidateDashboardPage', roles: ['CANDIDATE'] },
  { pattern: /^\/candidate\/jobs$/, module: candidatePages, exportName: 'ExploreJobsPage', roles: ['CANDIDATE'] },
  { pattern: /^\/candidate\/applications$/, module: candidatePages, exportName: 'ApplicationsPage', roles: ['CANDIDATE'] },
  { pattern: /^\/candidate\/applications\/new$/, module: candidatePages, exportName: 'ExternalApplicationFormPage', roles: ['CANDIDATE'] },
  { pattern: /^\/candidate\/applications\/(\d+)$/, module: candidatePages, exportName: 'ApplicationDetailsPage', keys: ['id'], roles: ['CANDIDATE'] },
  { pattern: /^\/candidate\/pipeline$/, module: candidatePages, exportName: 'CandidatePipelinePage', roles: ['CANDIDATE'] },
  { pattern: /^\/candidate\/interviews$/, module: candidatePages, exportName: 'InterviewsPage', roles: ['CANDIDATE'] },
  { pattern: /^\/candidate\/interviews\/(\d+)$/, module: candidatePages, exportName: 'InterviewDetailsPage', keys: ['id'], roles: ['CANDIDATE'] },
  { pattern: /^\/candidate\/question-bank$/, module: candidatePages, exportName: 'QuestionBankPage', roles: ['CANDIDATE'] },
  { pattern: /^\/candidate\/reminders$/, module: candidatePages, exportName: 'RemindersPage', roles: ['CANDIDATE'] },
  { pattern: /^\/candidate\/calendar$/, module: candidatePages, exportName: 'CalendarPage', roles: ['CANDIDATE'] },
  { pattern: /^\/candidate\/saved-jobs$/, module: candidatePages, exportName: 'SavedJobsPage', roles: ['CANDIDATE'] },
  { pattern: /^\/candidate\/profile$/, module: candidatePages, exportName: 'CandidateProfilePage', roles: ['CANDIDATE'] },
  { pattern: /^\/candidate\/settings$/, module: candidatePages, exportName: 'CandidateSettingsPage', roles: ['CANDIDATE'] },
  { pattern: /^\/recruiter\/dashboard$/, module: recruiterPages, exportName: 'RecruiterDashboardPage', roles: ['RECRUITER'], recruiterApproval: true },
  { pattern: /^\/recruiter\/jobs$/, module: recruiterPages, exportName: 'ManageJobsPage', roles: ['RECRUITER'], recruiterApproval: true },
  { pattern: /^\/recruiter\/jobs\/new$/, module: recruiterPages, exportName: 'CreateJobPage', roles: ['RECRUITER'], recruiterApproval: true },
  { pattern: /^\/recruiter\/jobs\/(\d+)$/, module: recruiterPages, exportName: 'EditJobPage', keys: ['id'], roles: ['RECRUITER'], recruiterApproval: true },
  { pattern: /^\/recruiter\/applicants$/, module: recruiterPages, exportName: 'ApplicantsPage', roles: ['RECRUITER'], recruiterApproval: true },
  { pattern: /^\/recruiter\/pipeline$/, module: recruiterPages, exportName: 'HiringPipelinePage', roles: ['RECRUITER'], recruiterApproval: true },
  { pattern: /^\/recruiter\/company$/, module: recruiterPages, exportName: 'CompanyProfilePage', roles: ['RECRUITER'], recruiterApproval: true },
  { pattern: /^\/recruiter\/applicants\/(\d+)$/, module: recruiterPages, exportName: 'ApplicantDetailsPage', keys: ['id'], roles: ['RECRUITER'], recruiterApproval: true },
  { pattern: /^\/recruiter\/profile$/, module: recruiterPages, exportName: 'RecruiterProfilePage', roles: ['RECRUITER'] },
  { pattern: /^\/admin\/dashboard$/, module: adminPages, exportName: 'AdminDashboardPage', roles: ['ADMIN'] },
  { pattern: /^\/admin\/users$/, module: adminPages, exportName: 'UsersPage', roles: ['ADMIN'] },
  { pattern: /^\/admin\/users\/(\d+)$/, module: adminPages, exportName: 'UserDetailsPage', keys: ['id'], roles: ['ADMIN'] },
  { pattern: /^\/admin\/recruiters$/, module: adminPages, exportName: 'RecruiterApprovalsPage', roles: ['ADMIN'] },
  { pattern: /^\/admin\/companies$/, module: adminPages, exportName: 'CompaniesPage', roles: ['ADMIN'] },
  { pattern: /^\/admin\/audit-logs$/, module: adminPages, exportName: 'AuditLogsPage', roles: ['ADMIN'] },
];

export function App() {
  const path = useCurrentPath();
  const { user, loading, error, dashboardPath } = useAuth();

  useEffect(() => {
    if (!loading && user && ['/login', '/register', '/oauth-success'].includes(path)) navigate(dashboardPath, true);
  }, [loading, user, path, dashboardPath]);

  const matched = routeDefinitions.map((route) => ({ route, match: path.match(route.pattern) })).find((entry) => entry.match);
  if (!matched) return <NotFound />;
  const { route, match } = matched;
  const params = Object.fromEntries((route.keys ?? []).map((key, index) => [key, match[index + 1]]));
  const Feature = route.module;
  const LazyPage = () => <Feature page={route.exportName} params={params} />;
  const permission = route.permission ?? requiredPermission(route, path);

  return (
    <>
      {error && <div className="connection-banner" role="status">{error} Live API requests may be unavailable.</div>}
      <Suspense fallback={<Loading label="Loading workspace…" />}>
        {route.roles
          ? <RoleGuard roles={route.roles} recruiterApproval={route.recruiterApproval}>{permission ? <PermissionGuard permission={permission}><LazyPage /></PermissionGuard> : <LazyPage />}</RoleGuard>
          : <LazyPage />}
      </Suspense>
    </>
  );
}

function requiredPermission(route, path) {
  if (route.roles?.includes('ADMIN')) return 'platform:administer';
  if (route.roles?.includes('RECRUITER') && route.recruiterApproval) return 'job:manage-company';
  if (route.roles?.includes('RECRUITER') && path === '/recruiter/profile') return 'profile:manage-own';
  if (route.roles?.includes('CANDIDATE') && path === '/candidate/jobs') return 'job:discover';
  if (route.roles?.includes('CANDIDATE') && ['/candidate/profile', '/candidate/settings'].includes(path)) return 'profile:manage-own';
  if (route.roles?.includes('CANDIDATE')) return 'application:manage-own';
  return null;
}

function NotFound() {
  return <main className="not-found"><img src={brand} alt="" /><span className="eyebrow">404 · Page not found</span><h1>This page isn’t part of the workspace.</h1><p>Choose a workspace page to continue.</p><a className="button button-primary" href="#/">Return home</a></main>;
}
