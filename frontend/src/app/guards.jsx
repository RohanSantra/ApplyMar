import { useEffect } from 'react';
import { useAuth } from './auth-context.jsx';
import { navigate } from './router.js';
import { AppShell } from '../components/shared/AppShell.jsx';
import { PendingApprovalPage } from '../features/auth/PendingApprovalPage.jsx';

export function RoleGuard({ roles, children, recruiterApproval = false }) {
  const { user, loading, dashboardPath } = useAuth();

  useEffect(() => {
    if (!loading && !user) navigate('/login');
    else if (!loading && user && !roles.some((role) => user.roles?.includes(role))) navigate(dashboardPath);
  }, [loading, user, roles, dashboardPath]);

  if (loading) return <div className="page-loading"><span className="spinner" />Restoring your session…</div>;
  if (!user || !roles.some((role) => user.roles?.includes(role))) return null;
  if (recruiterApproval && (user.accountStatus !== 'ACTIVE' || user.approvalStatus !== 'APPROVED')) {
    return <AppShell><PendingApprovalPage /></AppShell>;
  }
  return <AppShell>{children}</AppShell>;
}

export function PermissionGuard({ permission, children, fallback = null }) {
  const { user } = useAuth();
  return user?.effectivePermissions?.includes(permission) ? children : fallback ?? <section className="pending-page"><span className="eyebrow">Access controls</span><h1>This action isn’t available to your account.</h1><p>Your workspace permissions are supplied by ApplyMar. Contact an administrator if you believe access should be enabled.</p></section>;
}
